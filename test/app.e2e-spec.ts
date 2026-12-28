import { INestApplication, ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomBytes } from 'crypto';
import {mkdtempSync,mkdirSync,rmSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename,dirname} from 'node:path';
import {initializeJournal,openJournal,beginDeletion,DAY} from '../src/backup/journal';
import {backupTick,restoreBackup,maintainBackups,reconcilePending,BackupConfig} from '../src/backup/backup';
import {Usuario} from '../src/entities/usuario.entity';
import {UsuarioService} from '../src/usuario/usuario.service';
import { createConnection, Connection } from 'mysql2/promise';
import { DataSource } from 'typeorm';
import * as request from 'supertest';
import { databaseOptions } from '../src/config/database';
import { LESSONS } from '../src/learning/catalog';
import { POLICY_VERSION } from '../src/onboarding/onboarding.model';
import { Word } from '../src/entities/word.entity';
import { PracticeRound } from '../src/entities/practice-round.entity';
import { LearningEvent } from '../src/entities/learning-event.entity';
import { UsuarioWordStatus } from '../src/entities/status.entity';

const remoteHost=process.env.MINERVA_E2E_TIDB_HOST;
jest.setTimeout(remoteHost?180000:60000);
const enabled=process.env.MINERVA_E2E_MYSQL==='1';
// Never read the application .env for DB credentials; this suite creates its own uniquely named schema.
const suite=enabled?describe:describe.skip;
suite('Minerva / isolated MySQL HTTP integration',()=>{
 let app:INestApplication, admin:Connection, db:DataSource;
 const schema='minerva_e2e_'+randomBytes(8).toString('hex');
 let created=false;
 let backupRoot='';
 const savedEnv={...process.env};
 const password='Synthetic-Test-'+randomBytes(12).toString('hex');
 let token:string,other:string,id:number;
 const auth=(value=token)=>'Bearer '+value;
 const http=()=>request(app.getHttpServer());
 beforeAll(async()=>{
  const username=process.env.MINERVA_E2E_DB_USERNAME, dbPassword=process.env.MINERVA_E2E_DB_PASSWORD;
  const port=Number(process.env.MINERVA_E2E_DB_PORT||(remoteHost?4000:3306));
  if(!username||!dbPassword||!Number.isInteger(port)||port<1||port>65535)throw new Error('Set dedicated MINERVA_E2E_DB_USERNAME/PASSWORD/PORT.');
  if(remoteHost&&(!/^[a-z0-9][a-z0-9.-]*\.tidbcloud\.com$/i.test(remoteHost)||process.env.MINERVA_E2E_REMOTE_DISPOSABLE!=='1'))throw new Error('Remote E2E requires an explicitly designated disposable TiDB Cloud instance.');
  if(remoteHost&&process.env.MINERVA_MYSQL_BIN&&(!process.env.MINERVA_E2E_DB_CA||!process.env.MINERVA_E2E_RESTORE_CA||!process.env.MINERVA_E2E_RESTORE_PASSWORD||!Number.isInteger(Number(process.env.MINERVA_E2E_RESTORE_PORT))||Number(process.env.MINERVA_E2E_RESTORE_PORT)<1024||Number(process.env.MINERVA_E2E_RESTORE_PORT)>65535||Number(process.env.MINERVA_E2E_RESTORE_PORT)===3306))throw new Error('Remote backup drill requires explicit TLS CAs and a separate disposable local MySQL restore target.');
  const host=remoteHost||'127.0.0.1';
  const caPath=process.env.MINERVA_E2E_DB_CA;const ca=caPath?readFileSync(caPath,'utf8'):undefined;
  admin=await createConnection({host,port,user:username,password:dbPassword,connectTimeout:15000,ssl:remoteHost||ca?{...(ca?{ca}:{}),rejectUnauthorized:true,verifyIdentity:Boolean(remoteHost)}:undefined});
  if(remoteHost){
   const [rows]=await admin.query('SELECT VERSION() AS version') as any;
   if(!/tidb/i.test(rows[0]?.version||''))throw new Error('Remote host must identify itself as TiDB.');
  }
  await admin.query('CREATE DATABASE `'+schema+'` CHARACTER SET utf8mb4');created=true;
  const env={NODE_ENV:'test',DB_HOST:host,DB_PORT:String(port),DB_USERNAME:username,DB_PASSWORD:dbPassword,DB_DATABASE:schema,DB_SSL:remoteHost||ca?'true':'false',DB_SYNCHRONIZE:'false',JWT_SECRET:randomBytes(32).toString('hex'),JWT_EXPIRES_IN:'1h',ADMIN_USER_IDS:''};
  Object.assign(process.env,env);if(ca)process.env.DB_SSL_CA=ca;else delete process.env.DB_SSL_CA;
  delete process.env.DB_SSL_CA_FILE;
  // Every run gets its own journal, including remote tests without a native dump binary.
  {
   backupRoot=mkdtempSync(join(tmpdir(),'minerva-backup-e2e-'));
   mkdirSync(join(backupRoot,'journal'));mkdirSync(join(backupRoot,'storage'));
   const key=randomBytes(32);initializeJournal(join(backupRoot,'journal'),key);
   process.env.MINERVA_JOURNAL_DIR=join(backupRoot,'journal');process.env.MINERVA_JOURNAL_KEY=key.toString('hex');
  }
  db=new DataSource(databaseOptions(key=>process.env[key]));
  await db.initialize();await db.runMigrations({transaction:'none'});
  expect(await db.showMigrations()).toBe(false);
  // Verify physical uniqueness, not merely successful migration completion.
  const indexes=await db.query(`SELECT INDEX_NAME AS index_name, COLUMN_NAME AS column_name, NON_UNIQUE AS non_unique
    FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=? AND INDEX_NAME IN
    ('UQ_desafio_code','UQ_usuario_reset_hash','UQ_usuario_backup_identity')`,[schema]);
  for(const [index_name,column_name] of [['UQ_desafio_code','code'],['UQ_usuario_reset_hash','password_reset_hash'],['UQ_usuario_backup_identity','backup_identity']]){
   const matching=indexes.filter(row=>String(row.index_name).toLowerCase()===index_name.toLowerCase());
   expect(matching).toHaveLength(1);
   expect(matching[0].column_name).toBe(column_name);
   expect(Number(matching[0].non_unique)).toBe(0);
  }
  await db.getRepository(Word).insert({nome:'Book',traducao:'Livro',categoria:'Test fixture',dificuldade:'Beginner',exemplo:'A book.'});
  await db.destroy();
  const {AppModule}=await import('../src/app.module');
  const module=await Test.createTestingModule({imports:[AppModule]}).compile();
  app=module.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true,transformOptions:{enableImplicitConversion:true}}));
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  // Bind once: concurrent supertest requests must not race temporary server startup/shutdown.
  await app.listen(0,'127.0.0.1');db=app.get(DataSource);
  const a=await http().post('/auth/register').send({nome:'Test one',email:'one@example.test',senha:password}).expect(201);
  const b=await http().post('/auth/register').send({nome:'Test two',email:'two@example.test',senha:password}).expect(201);
  token=a.body.access_token;other=b.body.access_token;id=a.body.usuario.id_usuario;expect(id).toBeGreaterThan(0);
  // Distributed auto-increment values need not begin at 1. Allow only this synthetic account.
  app.get(ConfigService).set('ADMIN_USER_IDS',String(id));
 },remoteHost?180000:60000);
 afterAll(async()=>{
  try{if(app)await app.close();else if(db?.isInitialized)await db.destroy();}
  finally{
   try{if(created&&admin&&/^minerva_e2e_[a-f0-9]{16}$/.test(schema))await admin.query('DROP DATABASE `'+schema+'`');}
   finally{if(admin)await admin.end();if(backupRoot&&dirname(backupRoot)===tmpdir()&&/^minerva-backup-e2e-[a-zA-Z0-9]+$/.test(basename(backupRoot)))rmSync(backupRoot,{recursive:true,force:true});for(const key of Object.keys(process.env))if(!(key in savedEnv))delete process.env[key];Object.assign(process.env,savedEnv);}
  }
 },30000);
 it('register, login, onboarding, update name and protect private profile',async()=>{
  await http().get('/health').expect(200);
  await http().get('/ready').expect(200,{status:'ready'});
  await http().get('/auth/me').expect(401);
  const login=await http().post('/auth/login').send({email:'one@example.test',senha:password}).expect(201);
  expect(login.body.usuario).not.toHaveProperty('senha');
  await http().get('/usuarios/'+id).set('Authorization',auth(other)).expect(403);
  await http().put('/onboarding').set('Authorization',auth()).send({step:2,answers:[-1,-1,-1,-1,-1,-1],skipPlacement:true,level:'A1_INICIO',goal:'geral',minutes:10,days:5,policyVersion:POLICY_VERSION,termsAccepted:true,metricsOptIn:false,complete:true}).expect(200);
  await http().patch('/usuarios/me').set('Authorization',auth()).send({nome:'Updated student',xp_total:1000}).expect(400);
  const profile=await http().patch('/usuarios/me').set('Authorization',auth()).send({nome:'Updated student'}).expect(200);
  expect(profile.body.nome).toBe('Updated student');
 });
 it('persists lesson and prevents double XP on concurrent retry; validates rewards and history',async()=>{
  const lesson=LESSONS[0],q=lesson.questions[0];
  const path='/learning/lessons/'+lesson.id+'/answer';
  const body={questionId:q.id,option:q.correct};
  const responses=await Promise.all([0,1].map(()=>http().post(path).set('Authorization',auth()).send(body)));
  expect(responses.map(r=>r.status)).toEqual([201,201]);
  expect(await db.getRepository(LearningEvent).countBy({id_usuario:id})).toBe(1);
  for(const question of lesson.questions.slice(1))await http().post(path).set('Authorization',auth()).send({questionId:question.id,option:question.correct}).expect(201);
  const catalog=await http().get('/learning/catalog').set('Authorization',auth()).expect(200);
  expect(catalog.body.completed).toBe(1);
  const own=await http().get('/gamification/me').set('Authorization',auth()).expect(200);
  expect(own.body.xpTotal).toBe(lesson.questions.length*10+20);
  const otherProfile=await http().get('/gamification/me').set('Authorization',auth(other)).expect(200);
  expect(otherProfile.body.xpTotal).toBe(0);
  const next=LESSONS[1],first=next.questions[0];
  await http().post('/learning/lessons/'+next.id+'/answer').set('Authorization',auth()).send({questionId:first.id,option:first.correct}).expect(201);
  const challenges=await http().get('/desafios/diarios').set('Authorization',auth()).expect(200);
  const challenge=challenges.body.find(c=>c.desafio.tipo==='acertos');
  expect(challenge.concluido).toBe(true);
  const claim='/desafios/resgatar/'+challenge.id_usuario_desafio;
  await http().post(claim).set('Authorization',auth(other)).expect(404);
  const claims=await Promise.all([0,1].map(()=>http().post(claim).set('Authorization',auth())));
  expect(claims.map(r=>r.status)).toEqual([201,201]);
  expect(claims.map(r=>r.body.alreadyClaimed).sort()).toEqual([false,true]);
  const history=await http().get('/progress/history?page=1').set('Authorization',auth()).expect(200);
  expect(history.body.items.find(item=>item.sourceId===lesson.id)).toMatchObject({activity:'lesson',correct:lesson.questions.length});
  const overview=await http().get('/progress/me').set('Authorization',auth(other)).expect(200);
  expect(overview.body.sessions).toBe(0);
  const rank=await http().get('/usuarios/ranking').set('Authorization',auth()).expect(200);
  expect(rank.body[0]).toMatchObject({id_usuario:id,xp_total:own.body.xpTotal+10+30});
  expect(rank.body[0]).not.toHaveProperty('email');
 });
 it('starts and checks all practice modes with owned rounds, review schedule and retry',async()=>{
  for(const activity of ['vocabulary','hangman','charade','scramble','sentence','gap','listening','memory','rush']){
   const start=await http().post('/practice/rounds').set('Authorization',auth()).send({activity}).expect(201);
   const round=start.body.round;
   const resumed=await http().post('/practice/rounds').set('Authorization',auth()).send({activity}).expect(201);
   expect(resumed.body).toMatchObject({resumed:true,round:{id:round.id}});
   expect(round).toMatchObject({activity,status:'active',xp:0});
   expect(round).not.toHaveProperty('answer');
   const path='/practice/rounds/'+round.id+'/actions';
   await http().post(path).set('Authorization',auth(other)).send({seq:0,action:'cancel'}).expect(404);
   if(activity==='vocabulary'){
    const result=await http().post(path).set('Authorization',auth()).send({seq:0,action:'answer',value:'Livro'}).expect(201);
    expect(result.body).toMatchObject({correct:1,xp:10,status:'won'});
    await http().post(path).set('Authorization',auth()).send({seq:0,action:'answer',value:'Livro'}).expect(201);
    await db.getRepository(UsuarioWordStatus).createQueryBuilder().update().set({nextReviewAt:new Date(Date.now()-60000)}).where('fk_usuario = :id',{id}).execute();
    const review=await http().post('/practice/rounds').set('Authorization',auth()).send({activity:'review'}).expect(201);
    expect(review.body.round.activity).toBe('review');
    await http().post('/practice/rounds/'+review.body.round.id+'/actions').set('Authorization',auth()).send({seq:0,action:'answer',value:'Livro'}).expect(201);
   }else{
    const stored=await db.getRepository(PracticeRound).findOneByOrFail({id:round.id,id_usuario:id});
    const state=stored.state;
    let seq=0;
    let last:any;
    const answer=async(action:string,value:string)=>{
     last=(await http().post(path).set('Authorization',auth()).send({seq:seq++,action,value}).expect(201)).body;
    };
    if(activity==='hangman'){
     for(const letter of new Set(state.answer.toLowerCase()))await answer('guess',letter);
    }else if(activity==='charade'){
     await answer('answer',state.answer.split(/[/,]/)[0].trim());
    }else if(activity==='scramble'){
     const remaining=[...state.tiles];
     const ids=[...state.answer].map(letter=>remaining.splice(remaining.findIndex(tile=>tile.letter===letter),1)[0].id);
     await answer('answer',ids.join(','));
    }else if(activity==='memory'){
     for(const pair of new Set(state.game.cards.map(card=>card.pair)))
      for(const card of state.game.cards.filter(card=>card.pair===pair))await answer('flip',String(card.id));
    }else{
     for(const q of state.game.questions){
      if(activity==='sentence'){
       const words=q.answers[0].toLowerCase().replace(/[.!?,]/g,'').trim().split(/\s+/), remaining=[...q.options];
       await answer('answer',words.map(word=>remaining.splice(remaining.findIndex(o=>o.label===word),1)[0].id).join(','));
      }else await answer('answer',String(q.options.find(o=>o.label===q.answers[0]).id));
     }
    }
    expect(last.status).toBe('won');expect(last.xp).toBeGreaterThanOrEqual(0);
   }
   expect(await db.getRepository(PracticeRound).findOneBy({id:round.id,id_usuario:id})).not.toBeNull();
  }
 });
 it('measures concurrent registration and profile queries for 20 synthetic accounts',async()=>{
  const started=Date.now(),cpuStart=process.cpuUsage();
  const registrations=await Promise.all(Array.from({length:20},(_,i)=>http().post('/auth/register').send({nome:'Load '+i,email:'load'+i+'@example.test',senha:password})));
  expect(registrations.every(r=>r.status===201)).toBe(true);
  const durations:number[]=[];
  await Promise.all(registrations.map(async r=>{const before=Date.now();await http().get('/auth/me').set('Authorization',auth(r.body.access_token)).expect(200);durations.push(Date.now()-before);}));
  const studyDurations:number[]=[];
  await Promise.all(registrations.map(async r=>{
    const before=Date.now(),authorization=auth(r.body.access_token),lesson=LESSONS[0],q=lesson.questions[0];
    await http().post('/learning/lessons/'+lesson.id+'/answer').set('Authorization',authorization).send({questionId:q.id,option:q.correct}).expect(201);
    const progress=await http().get('/gamification/me').set('Authorization',authorization).expect(200);
    expect(progress.body.xpTotal).toBe(10);
    studyDurations.push(Date.now()-before);
  }));
  studyDurations.sort((a,b)=>a-b);
  console.log(JSON.stringify({studyP50Ms:studyDurations[9],studyP95Ms:studyDurations[18],cpu:process.cpuUsage(cpuStart),accounts:20}));
  durations.sort((a,b)=>a-b);
  console.log(JSON.stringify({accounts:20,totalMs:Date.now()-started,profileP50Ms:durations[9],profileP95Ms:durations[18],heapUsedBytes:process.memoryUsage().heapUsed}));
 });
 it('isolates account export, lesson review, logout and irreversible deletion',async()=>{
  const lesson=LESSONS[0],q=lesson.questions[0];
  await http().post('/learning/lessons/'+lesson.id+'/answer').set('Authorization',auth(other)).send({questionId:q.id,option:(q.correct+1)%3}).expect(201);
  const review=await http().get('/learning/review').set('Authorization',auth(other)).expect(200);
  expect(review.body.questions[0].id).toBe(q.id);
  expect(review.body.questions[0]).not.toHaveProperty('correct');
  await http().post('/learning/review/answer').set('Authorization',auth(other)).send({questionId:q.id,option:q.correct}).expect(201);
  expect((await http().get('/learning/review').set('Authorization',auth(other)).expect(200)).body.questions).toEqual([]);
  const exported=await http().get('/usuarios/me/export').set('Authorization',auth(other)).expect(200);
  expect(exported.body.profile.email).toBe('two@example.test');
  expect(exported.body.profile).not.toHaveProperty('senha');
  expect(exported.body.profile).not.toHaveProperty('push_token');
  await http().delete('/usuarios/me').set('Authorization',auth(other)).send({senha:'InvalidPassword'}).expect(400);
  await http().post('/auth/logout').set('Authorization',auth(other)).expect(201);
  await http().get('/auth/me').set('Authorization',auth(other)).expect(401);
  const next=(await http().post('/auth/login').send({email:'two@example.test',senha:password}).expect(201)).body.access_token;
  await http().delete('/usuarios/me').set('Authorization',auth(next)).send({senha:password}).expect(200);
  await http().get('/auth/me').set('Authorization',auth(next)).expect(401);
  await http().get('/auth/me').set('Authorization',auth()).expect(200);
 });
 it('enforces the new policy version and reissues password reset only for the authorized operator',async()=>{
  const syntheticEmail='recovery@example.test';
  const created=await http().post('/auth/register').send({nome:'Recovery fixture',email:syntheticEmail,senha:password}).expect(201);
  const recoveryToken=created.body.access_token;
  const current=await http().get('/onboarding').set('Authorization',auth(recoveryToken)).expect(200);
  expect(current.body.policyVersion).toBe('beta-3');
  const draft={step:0,answers:[-1,-1,-1,-1,-1,-1],skipPlacement:true,level:'A1_INICIO',goal:'geral',minutes:10,days:5,policyVersion:'beta-2',termsAccepted:true,metricsOptIn:false,complete:false};
  await http().put('/onboarding').set('Authorization',auth(recoveryToken)).send(draft).expect(409);
  await http().put('/onboarding').set('Authorization',auth(recoveryToken)).send({...draft,policyVersion:POLICY_VERSION}).expect(200);
  // Admin allowlist identifies only the synthetic operator of this schema.
   const path='/auth/admin/password-reset';
   await http().post(path).set('Authorization',auth(recoveryToken)).send({email:syntheticEmail}).expect(403);
   const issued=await http().post(path).set('Authorization',auth()).send({email:syntheticEmail}).expect(201);
   expect(issued.headers['cache-control']).toBe('no-store');
   expect(issued.body.code).toMatch(/^[a-f0-9]{64}$/);
   const replacement=await http().post(path).set('Authorization',auth()).send({email:syntheticEmail}).expect(201);
   expect(replacement.body.code).not.toBe(issued.body.code);
   const nextPassword='New-'+password;
   const reset='/auth/password-reset';
   await http().post(reset).send({code:issued.body.code,senha:nextPassword}).expect(400);
   const changed=await http().post(reset).send({code:replacement.body.code,senha:nextPassword}).expect(201);
   expect(changed.headers['cache-control']).toBe('no-store');
   await http().get('/auth/me').set('Authorization',auth(recoveryToken)).expect(401);
   await http().post(reset).send({code:replacement.body.code,senha:nextPassword}).expect(400);
   const relogin=await http().post('/auth/login').send({email:syntheticEmail,senha:nextPassword}).expect(201);
   await http().delete('/usuarios/me').set('Authorization',auth(relogin.body.access_token)).send({senha:nextPassword}).expect(200);
 });

 (process.env.MINERVA_MYSQL_BIN?it:it.skip)('validates encrypted backup, deletion reconciliation, tamper rejection and retention on real MySQL',async()=>{
  const bin=process.env.MINERVA_MYSQL_BIN;
  if(!bin)throw new Error('MINERVA_MYSQL_BIN required for native backup test');
  const journalDir=join(backupRoot,'journal'),storage=join(backupRoot,'storage');
  const journal=openJournal(journalDir,Buffer.from(process.env.MINERVA_JOURNAL_KEY!,'hex'));
  const source={host:remoteHost||'127.0.0.1',port:Number(process.env.MINERVA_E2E_DB_PORT),user:process.env.MINERVA_E2E_DB_USERNAME!,password:process.env.MINERVA_E2E_DB_PASSWORD!,database:schema,localFixture:!remoteHost,ca:process.env.MINERVA_E2E_DB_CA};
  const target=remoteHost?{host:'127.0.0.1',port:Number(process.env.MINERVA_E2E_RESTORE_PORT),user:'root',password:process.env.MINERVA_E2E_RESTORE_PASSWORD!,localFixture:true,ca:process.env.MINERVA_E2E_RESTORE_CA}:source;
  const cfg:BackupConfig={storage,key:randomBytes(32),journal,source,dumpBinary:join(bin,'mysqldump.exe'),mysqlBinary:join(bin,'mysql.exe')};
  const fixture=await http().post('/auth/register').send({nome:'Backup-only synthetic account',email:'backup@example.test',senha:password}).expect(201);
  const victim=fixture.body.usuario.id_usuario;
  const identity=(await db.getRepository(Usuario).findOneByOrFail({id_usuario:victim})).backup_identity;
  const initial=backupTick(cfg);expect(initial.fresh).toBe(true);expect(initial.created).not.toBeNull();const backup=initial.created!;
  expect(backupTick(cfg)).toMatchObject({created:null,fresh:true});
  const encrypted=readFileSync(backup.file);
  expect(encrypted.includes(Buffer.from('backup@example.test'))).toBe(false);
  expect(maintainBackups(cfg).fresh).toBe(true);
  expect(await app.get(UsuarioService).deleteAccount(victim,password)).toEqual({deleted:true});
  beginDeletion(journal,identity); // simulate a commit succeeded but confirmation was interrupted
  await expect(restoreBackup(cfg,backup.id,target)).rejects.toThrow('Unresolved');
  expect(await reconcilePending(cfg)).toMatchObject({confirmed:1,unresolved:0});
  // Authenticated envelope must reject modification before opening restore schema.
  const tampered=Buffer.from(encrypted);tampered[tampered.length-1]^=1;writeFileSync(backup.file,tampered);
  await expect(restoreBackup(cfg,backup.id,target)).rejects.toThrow();
  writeFileSync(backup.file,encrypted);
  const restored=await restoreBackup(cfg,backup.id,target);
  const targetAdmin=remoteHost?await createConnection({host:target.host,port:target.port,user:target.user,password:target.password,ssl:{ca:readFileSync(target.ca!),rejectUnauthorized:true}}):admin;
  try{
   const [rows]=await targetAdmin.query('SELECT id_usuario,session_version,password_reset_hash FROM `'+restored.database+'`.usuario') as any;
   expect(rows.find((row:any)=>row.id_usuario===victim)).toBeUndefined();
   expect(rows.find((row:any)=>row.id_usuario===id)).toMatchObject({session_version:1,password_reset_hash:null});
   expect(restored.requiresNewJwtSecret).toBe(true);
   expect(await db.getRepository(Usuario).findOneBy({id_usuario:victim})).toBeNull();
  }finally{try{if(/^minerva_restore_[a-f0-9]{12}$/.test(restored.database))await targetAdmin.query('DROP DATABASE `'+restored.database+'`');}finally{if(remoteHost)await targetAdmin.end();}}
  expect(maintainBackups(cfg,backup.createdAt+14*DAY)).toMatchObject({pruned:1,fresh:false});
  expect(existsSync(backup.file)).toBe(false);
  expect(maintainBackups(cfg,backup.createdAt+16*DAY).journalPruned).toBeGreaterThan(0);
 });

 it('enforces global HTTP rate limit',async()=>{
  // Health already used once; 100 more calls must eventually get throttled.
  const statuses:number[]=[];
  for(let i=0;i<101;i++)statuses.push((await http().get('/health')).status);
  expect(statuses).toContain(429);
 });
});
