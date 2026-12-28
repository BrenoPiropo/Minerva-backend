import {createCipheriv,createDecipheriv,createHash,randomBytes,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {realpathSync,statSync,readdirSync,readFileSync,openSync,writeFileSync,fsyncSync,closeSync,unlinkSync,renameSync} from 'node:fs';
import {isAbsolute,join,relative,sep} from 'node:path';
import {createConnection} from 'mysql2/promise';
import {DAY,Journal,UUID,readDeletions,pruneJournal,pendingDeletions,confirmDeletion} from './journal';

const MAGIC='MINERVA-BACKUP-1', MAX=64*1024*1024;
const NAME=/^minerva-([0-9a-f-]{36})\.backup$/;
const DATABASE=/^[a-zA-Z0-9_]{1,64}$/;
type Metadata={format:typeof MAGIC;id:string;createdAt:number;journalId:string;database:string;iv:string};
export type Connection={host:string;port:number;user:string;password:string;database:string;ca?:string;localFixture?:boolean};
export type BackupConfig={storage:string;key:Buffer;journal:Journal;source:Connection;dumpBinary:string;mysqlBinary:string};

function privateDirectory(path:string){
 if(!isAbsolute(path)||!statSync(path).isDirectory())throw new Error('Backup storage must be an existing private absolute directory');
 return realpathSync(path);
}
function separate(a:string,b:string){const inside=(x:string,y:string)=>{const rel=relative(x,y);return rel===''||(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep));};return !inside(a,b)&&!inside(b,a);}
function validateConfig(cfg:BackupConfig){
 const storage=privateDirectory(cfg.storage);
 if(!separate(storage,cfg.journal.directory))throw new Error('Backup and deletion journal directories must be separate');
 if(cfg.key.length!==32||cfg.key.equals(cfg.journal.key))throw new Error('Use independent AES and journal keys');
 return storage;
}
function connArgs(cfg:Connection){
 if(!DATABASE.test(cfg.database)||!cfg.host||!cfg.user||!cfg.password||!Number.isInteger(cfg.port)||cfg.port<1||cfg.port>65535)throw new Error('Invalid database connection');
 const fixture=cfg.localFixture===true&&cfg.host==='127.0.0.1'&&cfg.port!==3306&&/^minerva_(e2e|restore)_[a-f0-9]+$/.test(cfg.database);
 if(cfg.localFixture&&!fixture)throw new Error('Local fixture mode requires a disposable schema and a non-default loopback port');
 if(!fixture&&!cfg.ca)throw new Error('Verified TLS CA required for real backups');
 return ['--no-defaults','--protocol=TCP','--host='+cfg.host,'--port='+cfg.port,'--user='+cfg.user,
 ...(fixture&&cfg.ca?['--ssl-mode=VERIFY_CA','--ssl-ca='+cfg.ca]:fixture?['--ssl-mode=DISABLED']:['--ssl-mode=VERIFY_IDENTITY','--ssl-ca='+cfg.ca])];
}
function run(binary:string,args:string[],connection:Connection,input?:Buffer){
 const env:NodeJS.ProcessEnv={MYSQL_PWD:connection.password};
 for(const key of ['PATH','Path','SystemRoot','WINDIR','TEMP','TMP','LANG','LC_ALL'])if(process.env[key])env[key]=process.env[key];
 const result=spawnSync(binary,args,{input,env,maxBuffer:MAX,windowsHide:true,timeout:120_000});
 if(result.error||result.status!==0){const fixture=connection.localFixture===true&&/^minerva_(e2e|restore)_[a-f0-9]+$/.test(connection.database);const remoteFixture=process.env.NODE_ENV==='test'&&process.env.MINERVA_E2E_REMOTE_DISPOSABLE==='1'&&connection.host===process.env.MINERVA_E2E_TIDB_HOST&&/^[a-z0-9][a-z0-9.-]*\.tidbcloud\.com$/i.test(connection.host)&&/^minerva_e2e_[a-f0-9]{16}$/.test(connection.database);const detail=fixture||remoteFixture?String(result.stderr||'').replaceAll(connection.password,'[redacted]').slice(0,400):'';throw new Error('MySQL backup/restore command failed: '+(result.error?.name||result.status)+' '+detail);}
 return result.stdout;
}
function encrypt(plain:Buffer,meta:Metadata,key:Buffer){
 const header=Buffer.from(JSON.stringify(meta));
 const cipher=createCipheriv('aes-256-gcm',key,Buffer.from(meta.iv,'hex'));cipher.setAAD(header);
 return Buffer.concat([header,Buffer.from('\n'),cipher.update(plain),cipher.final(),cipher.getAuthTag()]);
}
function decode(file:Buffer,key:Buffer){
 const newline=file.indexOf(10);
 if(newline<1||newline>4096||file.length-newline<17)throw new Error('Invalid backup envelope');
 const header=file.subarray(0,newline),meta=JSON.parse(header.toString()) as Metadata;
 if(meta.format!==MAGIC||!UUID.test(meta.id)||!UUID.test(meta.journalId)||!DATABASE.test(meta.database)||!Number.isSafeInteger(meta.createdAt)||meta.createdAt<0||meta.createdAt>Date.now()+60_000||!(/^[a-f0-9]{24}$/i.test(meta.iv)))throw new Error('Invalid backup header');
 const decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(meta.iv,'hex'));decipher.setAAD(header);decipher.setAuthTag(file.subarray(-16));
 return {meta,plain:Buffer.concat([decipher.update(file.subarray(newline+1,-16)),decipher.final()])};
}
function writeNew(file:string,data:Buffer){
 const fd=openSync(file,'wx',0o600);try{writeFileSync(fd,data);fsyncSync(fd);}finally{closeSync(fd);}
}
function audit(storage:string,event:string,data:Record<string,unknown>){
 const at=Date.now();writeNew(join(storage,'audit-'+at+'-'+randomUUID()+'.json'),Buffer.from(JSON.stringify({at,event,...data})));
}
function readEnvelope(file:string,key:Buffer){
 if(statSync(file).size>MAX+8192)throw new Error('Backup exceeds supported size');
 return decode(readFileSync(file),key);
}
export function createBackup(cfg:BackupConfig){
 const storage=validateConfig(cfg);
 readDeletions(cfg.journal); // fail closed on unfinished or unverified journal.
 const createdAt=Date.now(), id=randomUUID();
 const meta:Metadata={format:MAGIC,id,createdAt,journalId:cfg.journal.marker.journalId,database:cfg.source.database,iv:randomBytes(12).toString('hex')};
 const plain=run(cfg.dumpBinary,[...connArgs(cfg.source),'--single-transaction','--skip-lock-tables','--no-tablespaces','--set-gtid-purged=OFF','--column-statistics=0','--default-character-set=utf8mb4',cfg.source.database],cfg.source);
 if(!plain.length)throw new Error('Empty backup');
 const file=join(storage,'minerva-'+id+'.backup');
 readDeletions(cfg.journal); // verify again after the snapshot.
 // No SQL dump is written to disk in plaintext.
 const envelope=encrypt(plain,meta,cfg.key);
 const temp=file+'.partial';
 writeNew(temp,envelope);renameSync(temp,file);
 audit(storage,'created',{id,bytes:envelope.length,sha256:createHash('sha256').update(envelope).digest('hex'),createdAt,expiresAt:createdAt+14*DAY});
 plain.fill(0);
 return {id,file,createdAt,expiresAt:createdAt+14*DAY};
}

export function maintainBackups(cfg:BackupConfig,now=Date.now()){
 const storage=validateConfig(cfg);
 let pruned=0,latest=0;
 for(const file of readdirSync(storage)){
  const match=NAME.exec(file);
  if(match){
   const path=join(storage,file);
   const {meta,plain}=readEnvelope(path,cfg.key);plain.fill(0);
   if(meta.id!==match[1]||meta.journalId!==cfg.journal.marker.journalId)throw new Error('Backup identity mismatch');
   if(now-meta.createdAt>=14*DAY){unlinkSync(path);audit(storage,'expired',{id:meta.id});pruned++;}
   else latest=Math.max(latest,meta.createdAt);
  }else if(/^audit-\d+-[0-9a-f-]{36}\.json$/.test(file)){
   const timestamp=Number(file.split('-')[1]);if(now-timestamp>=90*DAY)unlinkSync(join(storage,file));
  }else if(file.endsWith('.partial'))throw new Error('Incomplete backup requires operator review');
  else throw new Error('Unexpected backup storage entry');
 }
 const journalPruned=pruneJournal(cfg.journal,now);
 const fresh=latest>0&&now-latest<DAY;
 return {pruned,journalPruned,fresh,latest};
}

// Resolve only intents whose immutable identity is absent from the authoritative source.
export async function reconcilePending(cfg:BackupConfig){
 validateConfig(cfg);connArgs(cfg.source);
 const source=cfg.source;
 const db=await createConnection({host:source.host,port:source.port,user:source.user,password:source.password,database:source.database,ssl:source.ca?{ca:readFileSync(source.ca),rejectUnauthorized:true,verifyIdentity:!source.localFixture}:undefined});
 let confirmed=0,unresolved=0;
 try{for(const intent of pendingDeletions(cfg.journal)){const [rows]=await db.execute('SELECT COUNT(*) AS total FROM usuario WHERE backup_identity=?',[intent.identity]) as any;if(Number(rows[0].total)===0){confirmDeletion(cfg.journal,intent);confirmed++;}else unresolved++;}}
 finally{await db.end();}
 return {confirmed,unresolved};
}

// The restore target is always a new schema on an explicitly isolated local server.
// No source schema or customer database is overwritten; caller must promote separately
// only after validation, secret rotation and operational approval.
export async function restoreBackup(cfg:BackupConfig,id:string,target:Omit<Connection,'database'>){
 const started=Date.now(),storage=validateConfig(cfg);
 if(!UUID.test(id)||target.host!=='127.0.0.1'||target.port===3306||target.localFixture!==true)throw new Error('Restore requires an isolated local MySQL instance on a non-default port');
 const {meta,plain}=readEnvelope(join(storage,'minerva-'+id+'.backup'),cfg.key);
 if(meta.id!==id||meta.journalId!==cfg.journal.marker.journalId||meta.createdAt<cfg.journal.marker.at||started-meta.createdAt>=14*DAY)throw new Error('Expired backup or journal coverage mismatch');
 const deletions=readDeletions(cfg.journal);
 const database='minerva_restore_'+randomBytes(6).toString('hex');
 const connection:Connection={...target,database};
 const db=await createConnection({host:target.host,port:target.port,user:target.user,password:target.password,multipleStatements:false,ssl:target.ca?{ca:readFileSync(target.ca),rejectUnauthorized:true}:undefined});
 let created=false;
 try{
  await db.query('CREATE DATABASE `'+database+'` CHARACTER SET utf8mb4');created=true;
  run(cfg.mysqlBinary,[...connArgs(connection),'--binary-mode','--default-character-set=utf8mb4',database],connection,plain);
  await db.query('USE `'+database+'`');
  await db.beginTransaction();
  // Reconcile EVERY retained deletion, not merely the ones after backup creation.
  for(const entry of deletions){
   await db.execute('DELETE s FROM usuario_word_status s JOIN usuario u ON u.id_usuario=s.fk_usuario WHERE u.backup_identity=?',[entry.identity]);
   await db.execute('DELETE FROM usuario WHERE backup_identity=?',[entry.identity]);
  }
  await db.query('UPDATE usuario SET session_version=session_version+1, password_reset_hash=NULL, password_reset_expires_at=NULL, push_token=NULL');
  const [migrationRows]=await db.query('SELECT COUNT(*) AS total FROM migrations') as any;
  if(Number(migrationRows[0].total)<9)throw new Error('Restored migration history incomplete');
  const [accountRows]=await db.query('SELECT COUNT(*) AS total FROM usuario') as any;
  for(const entry of deletions){const [rows]=await db.execute('SELECT COUNT(*) AS total FROM usuario WHERE backup_identity=?',[entry.identity]) as any;if(Number(rows[0].total)!==0)throw new Error('Deletion reconciliation failed');}
  await db.commit();
  audit(storage,'restore-validated',{id,accounts:Number(accountRows[0].total),deletedRecords:deletions.length,durationMs:Date.now()-started});
  return {database,accounts:Number(accountRows[0].total),deletedRecords:deletions.length,requiresNewJwtSecret:true};
 }catch(e){
  await db.rollback().catch(()=>{});
  if(created&&/^minerva_restore_[0-9a-f]{12}$/.test(database))await db.query('DROP DATABASE `'+database+'`');
  throw e;
 }finally{plain.fill(0);await db.end();}
}

// Single hourly invocation. Create immediately if no current snapshot, then verify freshness.
// The deployment scheduler must prevent overlapping invocations and alert on nonzero exit.
export function backupTick(cfg: BackupConfig) {
 const before = maintainBackups(cfg);
 if (before.fresh && Date.now()-before.latest < 23*60*60*1000) return {created:null, ...before};
 const created = createBackup(cfg);
 const after = maintainBackups(cfg);
 if (!after.fresh) throw new Error('Backup tick did not produce a fresh snapshot');
 return {created, ...after};
}
