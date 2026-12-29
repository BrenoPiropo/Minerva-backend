import type { Usuario } from '../entities/usuario.entity';
import type { LearningEvent } from '../entities/learning-event.entity';
import type { Round } from '../practice/round';
export const XP_RULES = {
 vocabulary:{correct:10,completion:0},review:{correct:10,completion:0},
 hangman:{correct:10,completion:0},charade:{correct:10,completion:0},scramble:{correct:10,completion:0},
 sentence:{correct:10,completion:10},gap:{correct:10,completion:10},listening:{correct:10,completion:10},
 memory:{correct:5,completion:10},rush:{correct:10,completion:10},lesson:{correct:10,completion:20},
} as const;
export const GOALS=[30,50,100,150] as const;
export const dayKey=(now=new Date())=>now.toISOString().slice(0,10);
export const dayDelta=(a:string,b:string)=>(Date.parse(a)-Date.parse(b))/86400000;
export function storedDay(value:Date|string|null|undefined){
 if(typeof value==='string')return value.slice(0,10);
 if(!value)return '';
 return [value.getFullYear(),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
}
export const levelFor=(xp:number)=>Math.floor(Math.max(0,xp)/100)+1;
export function effectiveStreak(user:Pick<Usuario,'ultima_atividade'|'ofensiva_atual'>,today=dayKey()){
 const last=storedDay(user.ultima_atividade);
 return last&&dayDelta(today,last)>=0&&dayDelta(today,last)<=1?user.ofensiva_atual:0;
}
export function markStudy(user:Usuario,today:string){
 const last=storedDay(user.ultima_atividade);
 if(last===today || (last&&dayDelta(today,last)<0))return;
 user.ofensiva_atual=last&&dayDelta(today,last)===1?user.ofensiva_atual+1:1;
 user.maior_ofensiva=Math.max(user.maior_ofensiva,user.ofensiva_atual);
 const [year,month,day]=today.split('-').map(Number);
 user.ultima_atividade=new Date(year,month-1,day);
}
export type EventDraft=Pick<LearningEvent,'event_key'|'activity'|'kind'|'source_id'|'attempts'|'correct'|'xp'>;
export function practiceEvents(id:string,before:Round,after:Round):EventDraft[]{
 const events:EventDraft[]=[];
 const attempts=after.attempts-before.attempts,correct=after.correct-before.correct;
 const rule=XP_RULES[after.activity];
 if(attempts>0)events.push({event_key:'practice:'+id+':'+before.sequence,activity:after.activity,kind:'answer',source_id:id,attempts,correct,xp:correct*rule.correct});
 if(after.game?.endReason==='completed'&&before.status==='active'&&after.status!=='active'&&after.attempts>=(after.game.mode==='memory'?after.game.cards.length/2:after.game.questions.length)&&rule.completion>0)events.push({event_key:'practice:'+id+':complete',activity:after.activity,kind:'completion',source_id:id,attempts:0,correct:0,xp:rule.completion});
 return events;
}
export function lessonEvents(version:string,lesson:string,question:string,correct:boolean,completed:boolean):EventDraft[]{
 const prefix='lesson:'+version+':'+lesson+':';
 return [{event_key:prefix+question,activity:'lesson',kind:'answer',source_id:lesson,attempts:1,correct:correct?1:0,xp:correct?XP_RULES.lesson.correct:0},
 ...(completed?[{event_key:prefix+'complete',activity:'lesson',kind:'completion' as const,source_id:lesson,attempts:0,correct:0,xp:XP_RULES.lesson.completion}]:[])];
}
export function summarize(events: Pick<LearningEvent,'kind'|'xp'|'attempts'|'correct'|'activity'>[]){
 return events.reduce((total,e)=>{
  if(e.kind!=='reward'){total.xp+=e.xp;total.attempts+=e.attempts;total.correct+=e.correct;if(e.activity==='review')total.reviews+=e.correct;}
  return total;
 },{xp:0,attempts:0,correct:0,reviews:0});
}

export const DAILY_REPEATABLE_XP_CAP=300;
export const repeatableActivities=new Set(['vocabulary','hangman','charade','scramble','sentence','gap','listening','memory','rush']);
export const countsTowardPracticeCap=(event:Pick<LearningEvent,'activity'|'kind'>)=>event.kind!=='reward'&&repeatableActivities.has(event.activity);
export function limitPracticeXp(event:EventDraft,earned:number):EventDraft{
 return countsTowardPracticeCap(event)?{...event,xp:Math.max(0,Math.min(event.xp,DAILY_REPEATABLE_XP_CAP-earned))}:event;
}