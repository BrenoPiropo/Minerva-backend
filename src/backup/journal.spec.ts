import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,basename} from 'node:path';
import {randomBytes,randomUUID} from 'node:crypto';
import {initializeJournal,openJournal,beginDeletion,confirmDeletion,readDeletions,pruneJournal,DAY} from './journal';

describe('Independent deletion journal',()=>{
 let path:string;
 beforeEach(()=>{path=mkdtempSync(join(tmpdir(),'minerva-journal-test-'));});
 afterEach(()=>{if(dirname(path)===tmpdir()&&/^minerva-journal-test-[A-Za-z0-9]+$/.test(basename(path)))rmSync(path,{recursive:true,force:true});});
 it('blocks unresolved deletion, confirms identities and purges only after 15 days',()=>{
  const key=randomBytes(32),journal=initializeJournal(path,key);
  const identity=randomUUID(),intent=beginDeletion(journal,identity);
  expect(()=>readDeletions(journal)).toThrow('Unresolved');
  confirmDeletion(journal,intent);
  expect(readDeletions(journal)).toMatchObject([{identity,type:'confirmed'}]);
  expect(pruneJournal(journal,intent.at+14*DAY)).toBe(0);
  expect(pruneJournal(journal,intent.at+16*DAY)).toBe(1);
  expect(readDeletions(journal)).toEqual([]);
  expect(()=>openJournal(path,randomBytes(32))).toThrow('authentication');
 });
 it('detects journal tampering and refuses to reset an existing journal',()=>{
  const key=randomBytes(32),journal=initializeJournal(path,key);
  const intent=beginDeletion(journal,randomUUID());confirmDeletion(journal,intent);
  const file=join(path,intent.operation+'.confirmed.json');
  const content=JSON.parse(readFileSync(file,'utf8'));content.mac='0'.repeat(64);writeFileSync(file,JSON.stringify(content));
  expect(()=>readDeletions(journal)).toThrow('authentication');
  expect(()=>initializeJournal(path,key)).toThrow('nonempty');
 });
});
