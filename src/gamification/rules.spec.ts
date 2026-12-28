import {limitPracticeXp} from './rules';
import { dayKey, effectiveStreak, lessonEvents, levelFor, markStudy, practiceEvents, summarize } from './rules';
import { applyAction, newRound } from '../practice/round';
import { createGame } from '../practice/games';
import { Usuario } from '../entities/usuario.entity';
describe('MN10-050–054 reward and day rules',()=>{
 it('calculates a single level rule at thresholds',()=>{
  expect([0,99,100,250].map(levelFor)).toEqual([1,1,2,3]);
 });
 it('uses UTC day boundary, increments once daily and resets after a missed day',()=>{
  expect(dayKey(new Date('2026-12-27T23:59:59Z'))).toBe('2026-12-27');
  expect(dayKey(new Date('2026-12-28T00:00:00Z'))).toBe('2026-12-28');
  const user={ultima_atividade:null,ofensiva_atual:0,maior_ofensiva:0} as Usuario;
  markStudy(user,'2026-12-27');markStudy(user,'2026-12-27');
  expect(user.ofensiva_atual).toBe(1);
  markStudy(user,'2026-12-28');expect(user.ofensiva_atual).toBe(2);
  expect(effectiveStreak(user,'2026-12-29')).toBe(2);
  expect(effectiveStreak(user,'2026-12-30')).toBe(0);
  markStudy(user,'2026-12-30');expect(user).toMatchObject({ofensiva_atual:1,maior_ofensiva:2});
 });
 it('awards validated answers, never client claimed XP or duplicate action',()=>{
  const before=newRound('vocabulary',{targetId:'word-1',wordId:1,prompt:'Book',answer:'Livro'});
  const after=applyAction(before,0,'answer','livro');
  expect(practiceEvents('id',before,after)).toEqual([{event_key:'practice:id:0',activity:'vocabulary',kind:'answer',source_id:'id',attempts:1,correct:1,xp:10}]);
  expect(practiceEvents('id',after,after)).toEqual([]);
  expect(practiceEvents('id',before,applyAction(before,0,'cancel'))).toEqual([]);
 });
 it('awards no bonus for skip, timeout or early cancellation',()=>{
  const before=createGame('rush',false,1000);
  const expired=applyAction(before,0,'finish','',61000);
  expect(practiceEvents('r',before,expired)).toEqual([]);
  const game=createGame('gap',false);
  expect(practiceEvents('g',game,applyAction(game,0,'skip'))).toEqual([]);
 });
 it('deterministic lesson event keys and completion reward, daily target excludes reward claims',()=>{
  const events=lessonEvents('v1','l1','q1',true,true);
  expect(events.map(e=>e.xp)).toEqual([10,20]);
  expect(new Set(events.map(e=>e.event_key)).size).toBe(2);
  expect(summarize([...events,{activity:'challenge',kind:'reward',attempts:0,correct:0,xp:30},{activity:'review',kind:'answer',attempts:1,correct:1,xp:10}])).toEqual({xp:40,attempts:2,correct:2,reviews:1});
 });
});

test('caps repeatable XP without changing educational correctness, lessons or due reviews',()=>{
 const event={event_key:'r',activity:'charade',kind:'answer' as const,source_id:'r',attempts:1,correct:1,xp:10};
 expect(limitPracticeXp(event,295)).toMatchObject({xp:5,correct:1,attempts:1});
 expect(limitPracticeXp(event,300).xp).toBe(0);
 expect(limitPracticeXp({...event,activity:'lesson'},300).xp).toBe(10);
 expect(limitPracticeXp({...event,activity:'review'},300).xp).toBe(10);
});