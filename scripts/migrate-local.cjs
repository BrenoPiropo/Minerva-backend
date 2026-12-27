/* Only migrate the existing local development database; no reset/seed. */
require('reflect-metadata');
const fs=require('fs');
const path=require('path');
const dotenv=require('dotenv');
const {DataSource}=require('typeorm');
const {databaseOptions}=require('../dist/config/database');
async function main(){
 const config=dotenv.parse(fs.readFileSync(path.join(__dirname,'..','.env')));
 if(!['localhost','127.0.0.1','::1'].includes(config.DB_HOST)||
    String(config.DB_PORT||'3306')!=='3306'||config.DB_DATABASE!=='minerva_db'||config.NODE_ENV==='production')
    throw new Error('Migration bloqueada: configure minerva_db local na porta 3306.');
 const env={...config,DB_HOST:'127.0.0.1',DB_PORT:'3306',DB_SSL:'false',DB_SYNCHRONIZE:'false',NODE_ENV:'development'};
 const db=new DataSource(databaseOptions(k=>env[k]));
 await db.initialize();
 try{
   const applied=await db.runMigrations({transaction:'none'});
   if(await db.showMigrations())throw new Error('Migracoes pendentes.');
   console.log('Banco local atualizado. Migracoes aplicadas:',applied.map(m=>m.name));
 }finally{await db.destroy();}
}
main().catch(e=>{console.error('Migration nao concluida:',e.code||e.message);process.exitCode=1;});