import { BadRequestException } from '@nestjs/common';
import type { Activity, Action, Round } from './round';
import { sentences, gaps, listening, pairs, rush } from './game-catalog';

export const gameActivities = ['sentence','gap','listening','memory','rush'] as const;
export type GameActivity = typeof gameActivities[number];
export const isGame = (activity: Activity): activity is GameActivity => (gameActivities as readonly string[]).includes(activity);
type Option = {id: number; label: string};
type Question = {id: string; prompt: string; options: Option[]; answers: string[]; explanation: string; audio?: string};
type MemoryCard = {id:number; label:string; pair:string; language:'en'|'pt'};
type Feedback = {correct:boolean; answer:string; explanation:string; alternatives?:string[];skipped?:boolean};
export type GameState = {
 mode:GameActivity; questions:Question[]; index:number; feedback?:Feedback;
 cards:MemoryCard[]; opened:number[]; matched:number[];
 deadline?:number; endReason?:'completed'|'timeout'|'finished';
};
export function shuffle<T>(values:readonly T[], random=Math.random):T[] {
 const result=[...values];
 for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
const sentenceKey=(s:string)=>s.toLowerCase().replace(/[.!?,]/g,'').trim().replace(/\s+/g,' ');
function optionsFor(values:readonly string[], random:()=>number){
 return shuffle(values,random).map((label,id)=>({id,label}));
}
function questionBank(mode:GameActivity,random:()=>number):Question[]{
 if(mode==='sentence')return sentences.map(([id,prompt,answer,...alternatives])=>{
   const words=sentenceKey(answer).split(' ');
   let options=optionsFor(words,random);
   if(options.map(o=>o.label).join(' ')===words.join(' ')){
    const different=options.findIndex(o=>o.label!==options[0].label);
    if(different>0){[options[0],options[different]]=[options[different],options[0]];options=options.map((o,id)=>({...o,id}));}
   }
   return {id,prompt,options,answers:[answer,...alternatives],explanation:'Use a ordem das palavras para formar a frase em inglês.'};
 });
 if(mode==='listening')return listening.map(([id,answer,wrong,explanation])=>({id,prompt:'Ouça a frase e selecione a transcrição.',options:optionsFor([answer,...wrong],random),answers:[answer],explanation,audio:answer}));
 const bank=mode==='rush'?rush:gaps;
 return bank.map(([id,prompt,answer,wrong,explanation])=>({id,prompt,options:optionsFor([answer,...wrong],random),answers:[answer],explanation}));
}
export function createGame(mode:GameActivity,untimed=false,now=Date.now(),random=Math.random):Round{
 const questions=mode==='memory'?[]:shuffle(questionBank(mode,random),random).slice(0,mode==='listening'?8:10);
 const cards:MemoryCard[]=mode==='memory'?shuffle(shuffle(pairs,random).slice(0,6).flatMap(([pair,en,pt])=>[{pair,label:en,language:'en' as const},{pair,label:pt,language:'pt' as const}]),random).map((card,id)=>({...card,id})):[];
 const game:GameState={mode,questions,index:0,cards,opened:[],matched:[],...(mode==='rush'&&!untimed?{deadline:now+60000}:{})};
 return {activity:mode,targetId:mode==='memory'?'memory-a1-v1':mode==='rush'?'rush-a1-v1':questions[0].id,prompt:'',answer:'',guesses:[],attempts:0,correct:0,xp:0,sequence:0,status:'active',game};
}
function finish(round:Round,reason:GameState['endReason']){
 const game=round.game!;
 game.endReason=reason;
 const total=game.mode==='memory'?game.cards.length/2:game.questions.length;
 round.status=round.correct===total?'won':'lost';
 return round;
}
export function gameAction(round:Round,action:Action,value:string,now:number):Round{
 const g=round.game!;
 const game:GameState={...g,opened:[...g.opened],matched:[...g.matched]};
 round.game=game;
 if(game.deadline!==undefined&&now>=game.deadline)return finish(round,'timeout');
 if(action==='finish'&&game.mode==='rush')return finish(round,'finished');
 if(game.mode==='memory'){
  // A pair is one atomic attempt. A partially opened pair must be completed by flip.
  if(action==='flipPair'){
   if(!/^\d+,\d+$/.test(value)||game.opened.length===1)throw new BadRequestException('Invalid pair.');
   const [first,second]=value.split(',');
   if(Number(first)===Number(second))throw new BadRequestException('Choose distinct cards.');
   gameAction(round,'flip',first,now);
   return gameAction(round,'flip',second,now);
  }
  if(action!=='flip'||!/^\d+$/.test(value))throw new BadRequestException('Selecione uma carta válida.');
  const id=Number(value);
  if(!game.cards.some(c=>c.id===id)||game.matched.includes(id))throw new BadRequestException('Carta indisponível.');
  if(game.opened.length===2)game.opened=[];
  if(game.opened.includes(id))throw new BadRequestException('Escolha outra carta.');
  game.opened.push(id);
  if(game.opened.length===2){
   round.attempts++;
   const [first,second]=game.opened.map(i=>game.cards.find(c=>c.id===i)!);
   if(first.pair===second.pair){game.matched.push(...game.opened);game.opened=[];round.correct++;}
   if(game.matched.length===game.cards.length)return finish(round,'completed');
  }
  return round;
 }
 const q=game.questions[game.index];
 if(!q)throw new BadRequestException('Questão indisponível.');
 if(action==='skip'&&game.mode!=='rush'){
  game.feedback={correct:false,skipped:true,answer:q.answers[0],explanation:q.explanation};game.index++;
  return game.index===game.questions.length?finish(round,'completed'):round;
 }
 if(action!=='answer')throw new BadRequestException('Confirme uma resposta.');
 let correct:boolean;
 if(game.mode==='sentence'){
  const ids=value.split(',').map(Number);
  if(!/^\d+(,\d+)*$/.test(value)||ids.length!==q.options.length||new Set(ids).size!==ids.length||ids.some(id=>!q.options.some(o=>o.id===id)))throw new BadRequestException('Use cada peça uma única vez.');
  const sentence=ids.map(id=>q.options.find(o=>o.id===id)!.label).join(' ');
  correct=q.answers.some(a=>sentenceKey(a)===sentence);
 }else{
  const option=/^\d+$/.test(value)?q.options.find(o=>o.id===Number(value)):undefined;
  if(!option)throw new BadRequestException('Selecione uma alternativa válida.');
  correct=q.answers.includes(option.label);
 }
 round.attempts++;
 if(correct)round.correct++;
 game.feedback={correct,answer:q.answers[0],explanation:q.explanation,...(q.answers.length>1?{alternatives:q.answers.slice(1)}:{})};
 game.index++;
 if(game.index===game.questions.length)return finish(round,'completed');
 return round;
}
export function publicGame(round:Round,now=Date.now()){
 const g=round.game!;
 const q=round.status==='active'?g.questions[g.index]:undefined;
 const visible=new Set([...g.opened,...g.matched]);
 return {mode:g.mode,total:g.mode==='memory'?g.cards.length/2:g.questions.length,index:g.index,
  ...(q?{question:{id:q.id,prompt:q.prompt,options:q.options,...(q.audio?{audioText:q.audio}:{})}}:{}),
  ...(g.feedback?{feedback:g.feedback}:{}),
  ...(g.mode==='memory'?{pairActions:true,cards:g.cards.map(c=>({id:c.id,matched:g.matched.includes(c.id),faceUp:visible.has(c.id),...(visible.has(c.id)?{label:c.label,language:c.language}:{})}))}:{}),
  ...(g.deadline!==undefined?{remainingMs:Math.max(0,g.deadline-now)}:{}),
  ...(g.endReason?{endReason:g.endReason}:{})
 };
}
