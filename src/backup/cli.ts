import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createConnection} from 'mysql2/promise';
import {initializeJournal,journalFromEnvironment,parseKey} from './journal';
import {createBackup,maintainBackups,restoreBackup,reconcilePending,backupTick,BackupConfig,Connection} from './backup';
function required(key:string){const value=process.env[key];if(!value)throw new Error('Missing '+key);return value;}
function connection(prefix:string):Connection{
 return {host:required(prefix+'_HOST'),port:Number(required(prefix+'_PORT')),user:required(prefix+'_USER'),password:required(prefix+'_PASSWORD'),database:prefix==='MINERVA_BACKUP_DB'?required(prefix+'_NAME'):'restore_fixture',ca:process.env[prefix+'_CA'],localFixture:process.env[prefix+'_LOCAL_FIXTURE']==='1'};
}
async function run(){
 const command=process.argv[2];
 if(command==='init-journal'){initializeJournal(required('MINERVA_JOURNAL_DIR'),parseKey(required('MINERVA_JOURNAL_KEY'),'MINERVA_JOURNAL_KEY'));console.log('Deletion journal initialized');return;}
 const journal=journalFromEnvironment(true)!;
 const bin=process.env.MINERVA_MYSQL_BIN,ext=process.platform==='win32'?'.exe':'';
 const cfg:BackupConfig={storage:required('MINERVA_BACKUP_DIR'),key:parseKey(required('MINERVA_BACKUP_KEY'),'MINERVA_BACKUP_KEY'),journal,source:connection('MINERVA_BACKUP_DB'),dumpBinary:bin?join(bin,'mysqldump'+ext):'mysqldump',mysqlBinary:bin?join(bin,'mysql'+ext):'mysql'};
 if(command==='create'){const result=createBackup(cfg);console.log(JSON.stringify({id:result.id,expiresAt:new Date(result.expiresAt).toISOString()}));}
 else if(command==='maintain'){const result=maintainBackups(cfg);console.log(JSON.stringify(result));if(!result.fresh)process.exitCode=1;}
 else if(command==='tick'){const result=backupTick(cfg);console.log(JSON.stringify({created:result.created?.id??null,fresh:result.fresh,pruned:result.pruned,journalPruned:result.journalPruned}));}
 else if(command==='reconcile'){const result=await reconcilePending(cfg);console.log(JSON.stringify(result));if(result.unresolved)process.exitCode=1;}
 else if(command==='restore'){
  const target=connection('MINERVA_RESTORE_DB');const result=await restoreBackup(cfg,process.argv[3]||'',target);
  // Default CLI is a validation drill, never a destructive replacement of active schema.
  const db=await createConnection({host:target.host,port:target.port,user:target.user,password:target.password,ssl:target.ca?{ca:readFileSync(target.ca),rejectUnauthorized:true}:undefined});
  try{if(!/^minerva_restore_[a-f0-9]{12}$/.test(result.database))throw new Error('Unexpected restore schema');await db.query('DROP DATABASE `'+result.database+'`');}finally{await db.end();}
  console.log(JSON.stringify({...result,temporarySchemaDiscarded:true}));
 }
 else throw new Error('Use init-journal, create, maintain, tick, reconcile or restore <backup-id>');
}
run().catch(error=>{console.error('Backup operation failed:',error instanceof Error?error.message:'unknown error');process.exitCode=1;});
