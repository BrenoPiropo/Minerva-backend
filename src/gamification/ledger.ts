import { NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';
import { LearningEvent } from '../entities/learning-event.entity';
import { dayKey, EventDraft, levelFor, markStudy, summarize, countsTowardPracticeCap, limitPracticeXp, repeatableActivities } from './rules';
export async function lockUser(manager:EntityManager,id:number){
 const user=await manager.getRepository(Usuario).findOne({where:{id_usuario:id},lock:{mode:'pessimistic_write'}});
 if(!user)throw new NotFoundException('Conta não encontrada.');
 return user;
}
// Caller holds the account row lock for the entire transaction.
export async function appendEvents(manager:EntityManager,user:Usuario,events:EventDraft[],now=new Date()){
 const repo=manager.getRepository(LearningEvent);
 let xp=0,changed=false;
 let practiceXp=0;
 if(events.some(event=>event.xp>0&&countsTowardPracticeCap(event))){
  // Sum only eligible XP in SQL; do not hydrate every daily event on each answer.
  const row=await repo.createQueryBuilder('e').select('COALESCE(SUM(e.xp), 0)','total')
   .where('e.id_usuario = :id AND e.day = :day',{id:user.id_usuario,day:dayKey(now)})
   .andWhere('e.kind <> :reward',{reward:'reward'})
   .andWhere('e.activity IN (:...activities)',{activities:[...repeatableActivities]})
   .getRawOne<{total:string|number}>();
  practiceXp=Number(row?.total??0);
 }
 for(const event of events){
  if(await repo.findOneBy({id_usuario:user.id_usuario,event_key:event.event_key}))continue;
  const actual=limitPracticeXp(event,practiceXp);
  await repo.insert({...actual,id_usuario:user.id_usuario,day:dayKey(now),created_at:now});
  if(countsTowardPracticeCap(actual))practiceXp+=actual.xp;
  xp+=actual.xp;changed=true;
  if(event.kind==='answer'&&event.attempts>0)markStudy(user,dayKey(now));
 }
 if(changed){
  user.xp_total+=xp;user.nivel=String(levelFor(user.xp_total));
  await manager.getRepository(Usuario).save(user);
 }
 return xp;
}
export async function dailyStats(manager:EntityManager,id:number,day:string){
 return summarize(await manager.getRepository(LearningEvent).findBy({id_usuario:id,day}));
}
