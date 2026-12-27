/* Explicit local development reset; never run against remote/production databases. */
require('reflect-metadata');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mysql = require('mysql2/promise');
const { DataSource } = require('typeorm');
const { databaseOptions } = require('../dist/config/database');
const { Word } = require('../dist/entities/word.entity');
const { WordService } = require('../dist/word/word.service');

async function main() {
  const schema = 'minerva_db';
  if (process.argv[2] !== '--confirm-reset-minerva_db') {
    throw new Error('Reset nao autorizado. Use o script PowerShell com -ConfirmarReset.');
  }
  const config = dotenv.parse(fs.readFileSync(path.join(__dirname, '..', '.env')));
  if (!['localhost', '127.0.0.1', '::1'].includes(config.DB_HOST) ||
      String(config.DB_PORT || '3306') !== '3306' ||
      config.DB_DATABASE !== schema ||
      config.NODE_ENV === 'production') {
    throw new Error('Reset bloqueado: .env deve apontar para minerva_db local, porta 3306, fora de producao.');
  }
  if (!config.DB_USERNAME || !config.DB_PASSWORD) throw new Error('Configure as credenciais locais no .env.');
  const opts = { host:'127.0.0.1', port:3306, user:config.DB_USERNAME, password:config.DB_PASSWORD, connectTimeout:5000 };
  const permitted = new Set(['usuario', 'word', 'desafio_diario', 'usuario_word_status', 'usuario_desafio', 'usuario_onboarding', 'usuario_learning', 'practice_round', 'learning_event', 'migrations', 'typeorm_metadata']);
  // Validate the entire migration chain on a separate newly-created empty schema
  // before removing any data from the specifically authorized local schema.
  const scratch = 'minerva_reset_check_' + require('crypto').randomBytes(6).toString('hex');
  const admin = await mysql.createConnection(opts);
  const setup = async (database) => {
    const env = {...config, DB_HOST:'127.0.0.1', DB_PORT:'3306', DB_DATABASE:database, DB_SSL:'false', DB_SYNCHRONIZE:'false', NODE_ENV:'development'};
    const db = new DataSource({...databaseOptions(key=>env[key]), synchronize:false});
    await db.initialize();
    try {
      const applied=await db.runMigrations({transaction:'none'});
      if(await db.showMigrations()) throw new Error('Migrations ainda pendentes.');
      const seed = await new WordService(db.getRepository(Word)).seedWords();
      const [row] = await db.query('SELECT COUNT(*) AS total FROM usuario');
      if(Number(row.total)!==0) throw new Error('Banco de teste nao esta vazio.');
      const [goal] = await db.query("SELECT COUNT(*) AS total FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='usuario' AND COLUMN_NAME='daily_goal_xp'");
      if(Number(goal.total)!==1) throw new Error('Coluna daily_goal_xp nao criada.');
      return {migrations:applied.length, vocabulary:seed.count};
    } finally {await db.destroy();}
  };
  try {
    const [tables] = await admin.execute('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=?',[schema]);
    if(tables.some(t=>!permitted.has(t.TABLE_NAME))) throw new Error('Banco contem tabelas desconhecidas. Reset bloqueado.');
    if(!/^minerva_reset_check_[a-f0-9]{12}$/.test(scratch)) throw new Error('Nome de banco de validacao invalido.');
    let scratchCreated=false;
    try {
      await admin.query('CREATE DATABASE `'+scratch+'` CHARACTER SET utf8mb4');
      scratchCreated=true;
      const result=await setup(scratch);
      console.log('Migracoes e seed validadas no banco descartavel:',result);
    } finally {
      if(scratchCreated) await admin.query('DROP DATABASE `'+scratch+'`');
    }
    console.log('Recriando exclusivamente minerva_db local. Os registros antigos serao apagados.');
    await admin.query('DROP DATABASE IF EXISTS `minerva_db`');
    await admin.query('CREATE DATABASE `minerva_db` CHARACTER SET utf8mb4');
    const result=await setup(schema);
    console.log('Banco pronto:',result);
  } finally { await admin.end(); }
}
main().catch(err=>{
  // Do not dump connection options, queries containing credentials or user records.
  console.error('Reset nao concluido:',err.code||err.message);
  process.exitCode=1;
});
