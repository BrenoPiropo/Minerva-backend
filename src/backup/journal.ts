import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
import {existsSync,realpathSync,statSync,readFileSync,readdirSync,openSync,writeFileSync,fsyncSync,closeSync,unlinkSync} from 'node:fs';
import {isAbsolute,join} from 'node:path';

export const DAY=86_400_000;
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY=/^[a-f0-9]{64}$/i;
type Marker={type:'marker';journalId:string;at:number};
type RecordEntry={type:'intent'|'confirmed';journalId:string;operation:string;identity:string;at:number};
type Entry=Marker|RecordEntry;
export type Journal={directory:string;key:Buffer;marker:Marker};

export function parseKey(value:unknown,name:string){
 if(typeof value!=='string'||!KEY.test(value))throw new Error(name+' must be 32 random bytes encoded as hex');
 return Buffer.from(value,'hex');
}
function sign(entry:Entry,key:Buffer){const body=JSON.stringify(entry);return JSON.stringify({body,mac:createHmac('sha256',key).update(body).digest('hex')});}
function read(file:string,key:Buffer):Entry {
 const {body,mac}=JSON.parse(readFileSync(file,'utf8'));
 if(typeof body!=='string'||typeof mac!=='string'||!KEY.test(mac)||!timingSafeEqual(Buffer.from(mac,'hex'),createHmac('sha256',key).update(body).digest()))throw new Error('Invalid deletion journal authentication');
 const entry=JSON.parse(body) as Entry;
 if(!UUID.test(entry.journalId)||!Number.isSafeInteger(entry.at)||entry.at<0||entry.at>Date.now()+60_000)throw new Error('Invalid deletion journal record');
 if(entry.type!=='marker'&&(!['intent','confirmed'].includes(entry.type)||!UUID.test(entry.operation)||!UUID.test(entry.identity)))throw new Error('Invalid deletion journal record');
 return entry;
}
function append(directory:string,file:string,entry:Entry,key:Buffer){
 const fd=openSync(join(directory,file),'wx',0o600);
 try {writeFileSync(fd,sign(entry,key));fsyncSync(fd);}finally{closeSync(fd);}
 // On Linux persist directory metadata as well. Windows file content is flushed above.
 if(process.platform!=='win32'){const d=openSync(directory,'r');try{fsyncSync(d);}finally{closeSync(d);}}
}
function directoryPath(directory:string){
 if(!isAbsolute(directory)||!statSync(directory).isDirectory())throw new Error('Deletion journal must be an existing absolute private directory');
 return realpathSync(directory);
}
export function initializeJournal(directory:string,key:Buffer){
 const path=directoryPath(directory);
 if(readdirSync(path).length)throw new Error('Refusing to initialize nonempty journal');
 append(path,'journal.json',{type:'marker',journalId:randomUUID(),at:Date.now()},key);
 return openJournal(path,key);
}
export function openJournal(directory:string,key:Buffer):Journal{
 const path=directoryPath(directory);
 const marker=read(join(path,'journal.json'),key);
 if(marker.type!=='marker')throw new Error('Missing journal marker');
 return {directory:path,key,marker};
}
export function journalFromEnvironment(required=process.env.NODE_ENV==='production'):Journal|null{
 const dir=process.env.MINERVA_JOURNAL_DIR, secret=process.env.MINERVA_JOURNAL_KEY;
 if(!dir&&!secret&&!required)return null;
 if(!dir)throw new Error('MINERVA_JOURNAL_DIR missing');
 return openJournal(dir,parseKey(secret,'MINERVA_JOURNAL_KEY'));
}
export function beginDeletion(journal:Journal,identity:string){
 if(!UUID.test(identity))throw new Error('Missing immutable deletion identity');
 const operation=randomUUID(); const record:RecordEntry={type:'intent',journalId:journal.marker.journalId,operation,identity,at:Date.now()};
 append(journal.directory,operation+'.intent.json',record,journal.key);
 return record;
}
export function confirmDeletion(journal:Journal,intent:RecordEntry){
 if(intent.type!=='intent'||intent.journalId!==journal.marker.journalId)throw new Error('Invalid deletion intent');
 append(journal.directory,intent.operation+'.confirmed.json',{...intent,type:'confirmed',at:Date.now()},journal.key);
}
function scanDeletions(journal:Journal){
 const rows=new Map<string,{intent?:RecordEntry;confirmed?:RecordEntry}>();
 for(const file of readdirSync(journal.directory)){
  if(file==='journal.json')continue;
  if(!/^[0-9a-f-]{36}\.(intent|confirmed)\.json$/i.test(file))throw new Error('Unexpected journal file');
  const record=read(join(journal.directory,file),journal.key);
  if(record.type==='marker'||record.journalId!==journal.marker.journalId||file!==record.operation+'.'+record.type+'.json')throw new Error('Journal record does not match filename');
  const row=rows.get(record.operation)||{};row[record.type]=record;rows.set(record.operation,row);
 }
 for(const row of rows.values()){
  if(!row.intent||(row.confirmed&&(row.intent.identity!==row.confirmed.identity||row.confirmed.at<row.intent.at)))throw new Error('Invalid journal pair');
 }
 return [...rows.values()];
}
export function pendingDeletions(journal:Journal){return scanDeletions(journal).filter(row=>!row.confirmed).map(row=>row.intent!);}
export function readDeletions(journal:Journal){
 const rows=scanDeletions(journal);
 if(rows.some(row=>!row.confirmed))throw new Error('Unresolved deletion intent: restore blocked until reconciled');
 return rows.map(row=>row.confirmed!);
}
export function pruneJournal(journal:Journal,now=Date.now()){
 const expired=readDeletions(journal).filter(r=>now-r.at>=15*DAY);
 // Deletion only of records whose retention ended. A crash between files blocks restore (fail closed).
 for(const r of expired){
  for(const suffix of ['confirmed','intent']){
   const file=join(journal.directory,r.operation+'.'+suffix+'.json');
   if(existsSync(file))unlinkSync(file);
  }
 }
 return expired.length;
}
