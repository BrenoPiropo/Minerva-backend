import { applyAction, publicRound } from './round';
import { createGame, gameActivities, publicGame } from './games';
import { sentences, gaps, pairs, rush, listening } from './game-catalog';

describe('MN10-042–049 educational minigames',()=>{
 it('has ten distinct reviewed entries for each bank, with unique IDs',()=>{
  const entries=[...sentences,...gaps,...listening,...pairs,...rush];
  expect(new Set(entries.map(row=>row[0])).size).toBe(50);
  for(const bank of [sentences,gaps,listening,pairs,rush])expect(bank).toHaveLength(10);
  for(const [, ,answer,wrong] of [...gaps,...rush])expect(new Set([answer,...wrong]).size).toBe(4);
 });
 it.each(gameActivities)('creates server-owned active %s rounds without leaking secret state',mode=>{
  const round=createGame(mode,false,1000,()=>0.99);
  const view=publicRound('round',round);
  expect(view).toMatchObject({id:'round',activity:mode,status:'active',correct:0,xp:0,sequence:0});
  expect(view).not.toHaveProperty('answer');
  expect(view.game).not.toHaveProperty('questions');
  const json=JSON.stringify(view.game);
  expect(json).not.toContain('"answers"');expect(json).not.toContain('"pair"');
 });
 it('accepts alternative sentence order and uses repeated pieces exactly once',()=>{
  const round=createGame('sentence',false,0,()=>0.99);
  const q=round.game!.questions[0];
  expect(q.id).toBe('sb-01');
  const available=[...q.options];
  const order=q.answers[1].toLowerCase().replace(/[.!?,]/g,'').split(' ').map(w=>available.splice(available.findIndex(o=>o.label===w),1)[0].id).join(',');
  expect(()=>applyAction(round,0,'answer','0,0,0,0,0')).toThrow();
  const result=applyAction(round,0,'answer',order);
  expect(result).toMatchObject({status:'active',correct:1,attempts:1,game:{index:1}});
  expect(publicGame(result).feedback?.alternatives).toContain(q.answers[1]);
  expect(applyAction(result,0,'answer',order)).toBe(result);
 });
 it('uses unique tile IDs even for repeated words',()=>{
  // sb-08 contains two occurrences of "the".
  const round=createGame('sentence',false,0,()=>0.99);
  round.game!.questions[0].options=[{id:0,label:'the'},{id:1,label:'the'},{id:2,label:'cat'}];
  round.game!.questions[0].answers=['The cat the.'];
  expect(applyAction(round,0,'answer','0,2,1').correct).toBe(1);
  expect(()=>applyAction(round,0,'answer','0,2,0')).toThrow();
 });
 it.each(['gap','listening'] as const)('validates single selection and gives correction for %s',mode=>{
  const row=createGame(mode);
  const q=row.game!.questions[0];
  expect(()=>applyAction(row,0,'answer','0,1')).toThrow();
  const wrong=q.options.find(o=>!q.answers.includes(o.label))!;
  const result=applyAction(row,0,'answer',String(wrong.id));
  expect(result).toMatchObject({status:'active',correct:0,attempts:1,game:{index:1}});
  expect(publicGame(result).feedback).toMatchObject({correct:false,answer:q.answers[0],explanation:q.explanation});
  if(mode==='listening')expect(publicGame(row).question?.audioText).toBe(q.answers[0]);
 });
 it('keeps hidden cards secret, rejects same card, handles mismatch and locks matched pairs',()=>{
  let row=createGame('memory',false,0,()=>0.99);
  const cards=row.game!.cards;
  expect(cards).toHaveLength(12);
  expect(new Set(cards.map(c=>c.id)).size).toBe(12);
  expect(publicGame(row).cards?.every(c=>!c.faceUp&&!('label' in c))).toBe(true);
  const a=cards[0], wrong=cards.find(c=>c.pair!==a.pair)!, b=cards.find(c=>c.pair===a.pair&&c.id!==a.id)!;
  row=applyAction(row,0,'flip',String(a.id));
  expect(row.attempts).toBe(0);
  expect(applyAction(row,0,'flip',String(a.id))).toBe(row);
  expect(()=>applyAction(row,1,'flip',String(a.id))).toThrow();
  row=applyAction(row,1,'flip',String(wrong.id));
  expect(row).toMatchObject({correct:0,attempts:1});
  expect(publicGame(row).cards?.filter(c=>c.faceUp)).toHaveLength(2);
  row=applyAction(row,2,'flip',String(b.id));
  row=applyAction(row,3,'flip',String(a.id));
  expect(row).toMatchObject({correct:1,attempts:2});
  expect(()=>applyAction(row,4,'flip',String(a.id))).toThrow();
  for(const card of cards.filter(c=>!row.game!.matched.includes(c.id))){
   if(row.game!.matched.includes(card.id))continue;
   const other=cards.find(c=>c.pair===card.pair&&c.id!==card.id)!;
   row=applyAction(row,row.sequence,'flip',String(card.id));
   row=applyAction(row,row.sequence,'flip',String(other.id));
  }
  expect(row).toMatchObject({status:'won',correct:6,attempts:7,xp:0});
 });
 it('rush uses distinct questions, counts answers once, and enforces the server deadline',()=>{
  let row=createGame('rush',false,1000,()=>0.99);
  expect(new Set(row.game!.questions.map(q=>q.id)).size).toBe(10);
  expect(publicGame(row,1000).remainingMs).toBe(60000);
  const opt=row.game!.questions[0].options.find(o=>row.game!.questions[0].answers.includes(o.label))!;
  row=applyAction(row,0,'answer',String(opt.id),60000);
  expect(row).toMatchObject({status:'active',attempts:1,correct:1});
  expect(applyAction(row,0,'answer',String(opt.id),62000)).toBe(row);
  row=applyAction(row,1,'answer','0',61000);
  expect(row).toMatchObject({status:'lost',attempts:1,correct:1,game:{endReason:'timeout'}});
 });
 it('supports untimed accessibility and preserves partial results on finish',()=>{
  let row=createGame('rush',true,0);
  expect(publicGame(row,1000000).remainingMs).toBeUndefined();
  const correct=row.game!.questions[0].options.find(o=>row.game!.questions[0].answers.includes(o.label))!;
  row=applyAction(row,0,'answer',String(correct.id),1000000);
  expect(row.status).toBe('active');
  row=applyAction(row,1,'finish','',1000000);
  expect(row).toMatchObject({status:'lost',attempts:1,correct:1,xp:0,game:{endReason:'finished'}});
 });
 it.each(['sentence','gap','listening'] as const)('advances unique %s questions and completes after the full bank selection',mode=>{
  let row=createGame(mode,false,0,()=>0.99);
  const total=mode==='listening'?8:10;
  expect(row.game!.questions).toHaveLength(total);
  expect(new Set(row.game!.questions.map(q=>q.id)).size).toBe(total);
  row=applyAction(row,0,'skip');
  expect(row).toMatchObject({status:'active',attempts:0,correct:0,game:{index:1,feedback:{skipped:true}}});
  expect(applyAction(row,0,'skip')).toBe(row);
  while(row.status==='active'){
   const q=row.game!.questions[row.game!.index];
   let value:string;
   if(mode==='sentence'){
    const available=[...q.options];
    value=q.answers[0].toLowerCase().replace(/[.!?,]/g,'').split(' ').map(w=>available.splice(available.findIndex(o=>o.label===w),1)[0].id).join(',');
   }else value=String(q.options.find(o=>q.answers.includes(o.label))!.id);
   row=applyAction(row,row.sequence,'answer',value);
  }
  expect(row).toMatchObject({status:'lost',attempts:total-1,correct:total-1,game:{endReason:'completed'}});
 });
 it.each(gameActivities)('cancels %s without rewards',mode=>{
  const result=applyAction(createGame(mode),0,'cancel');
  expect(result).toMatchObject({status:'cancelled',correct:0,xp:0,attempts:0});
 });
});


it('batches memory pairs atomically without revealing untouched cards or accepting stale/duplicated moves',()=>{
 const row=createGame('memory',false,0,()=>0.99);
 const [a]=row.game!.cards;
 const b=row.game!.cards.find(c=>c.pair===a.pair&&c.id!==a.id)!;
 const wrong=row.game!.cards.find(c=>c.pair!==a.pair)!;
 expect(publicGame(row).pairActions).toBe(true);
 expect(()=>applyAction(row,0,'flipPair',a.id+','+a.id)).toThrow();
 expect(()=>applyAction(row,0,'flipPair',a.id+',999')).toThrow();
 expect(row).toMatchObject({sequence:0,attempts:0,correct:0});
 expect(row.game!.opened).toEqual([]);
 const partial=applyAction(row,0,'flip',String(a.id));
 expect(()=>applyAction(partial,1,'flipPair',b.id+','+wrong.id)).toThrow();
 const value=a.id+','+b.id;
 const batched=applyAction(row,0,'flipPair',value);
 const legacy=applyAction(partial,1,'flip',String(b.id));
 expect(batched).toMatchObject({sequence:1,attempts:legacy.attempts,correct:legacy.correct});
 expect(batched.game!.matched).toEqual(legacy.game!.matched);
 expect(applyAction(batched,0,'flipPair',value)).toBe(batched);
 expect(()=>applyAction(batched,0,'flipPair',wrong.id+','+b.id)).toThrow();
 expect(publicGame(batched).cards!.filter(c=>!c.matched).every(c=>!('label' in c))).toBe(true);
 expect(()=>applyAction(batched,1,'flipPair',a.id+','+wrong.id)).toThrow();
 for(const mode of gameActivities.filter(m=>m!=='memory'))expect(()=>applyAction(createGame(mode),0,'flipPair','0,1')).toThrow();
});
