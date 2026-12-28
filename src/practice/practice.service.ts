import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, IsNull, LessThanOrEqual } from 'typeorm';
import { randomUUID } from 'crypto';
import { PracticeRound } from '../entities/practice-round.entity';
import { Word } from '../entities/word.entity';
import { appendEvents,lockUser } from '../gamification/ledger';
import { practiceEvents } from '../gamification/rules';
import { UsuarioWordStatus } from '../entities/status.entity';
import { Activity, Action, applyAction, newRound, nextReview, publicRound } from './round';
import { createGame, isGame } from './games';
import { riddles } from './charades';
export const ROUND_TTL_MS=24*60*60*1000;
export function dueWhere(id: number, now = new Date()) {
  return [
    { usuario: { id_usuario: id }, status_revisao: 1, nextReviewAt: IsNull() },
    { usuario: { id_usuario: id }, status_revisao: 1, nextReviewAt: LessThanOrEqual(now) },
  ];
}
@Injectable()
export class PracticeService {
  constructor(private readonly db: DataSource) {}
  async start(id: number, activity: Activity, difficulty?: string, untimed = false) {
    return this.db.transaction(async manager=>{
    // One account lock serializes starts, actions and deletion in the same order.
    await lockUser(manager,id);
    const rounds=manager.getRepository(PracticeRound);
    const active=await rounds.createQueryBuilder('r')
      .where('r.id_usuario = :id',{id})
      .andWhere("JSON_UNQUOTE(JSON_EXTRACT(r.state, '$.activity')) = :activity",{activity})
      .andWhere("JSON_UNQUOTE(JSON_EXTRACT(r.state, '$.status')) = 'active'")
      .orderBy('r.updatedAt','DESC').addOrderBy('r.id','ASC').getMany();
    const now=Date.now();
    let resume:PracticeRound|undefined;
    for(const row of active){
      if(!resume&&now-row.updatedAt.getTime()<ROUND_TTL_MS&&
        (row.state.game?.deadline===undefined||row.state.game.deadline>now))resume=row;
      else{
        // Older duplicates and expired rounds are closed, preserving confirmed XP.
        row.state={...row.state,status:'cancelled'};
        await rounds.save(row);
      }
    }
    if(resume)return {round:publicRound(resume.id,resume.state),resumed:true};
    let state;
    if (isGame(activity)) {
      state = createGame(activity, untimed);
    } else if (activity === 'charade') {
      state = newRound(activity, riddles[Math.floor(Math.random() * riddles.length)]);
    } else {
      let word: Word | undefined;
      if (activity === 'review') {
        const due = await manager.getRepository(UsuarioWordStatus).find({ where: dueWhere(id), relations: ['word'], order: { nextReviewAt: 'ASC', id_status: 'ASC' }, take: 1 });
        word = due[0]?.word;
      } else {
        const q = manager.getRepository(Word).createQueryBuilder('w')
          .leftJoin('usuario_word_status', 's', 's.fk_word = w.idWord AND s.fk_usuario = :id', { id });
        q.andWhere("NOT EXISTS (SELECT 1 FROM word w2 WHERE w2.idWord < w.idWord AND LOWER(TRIM(w2.nome))=LOWER(TRIM(w.nome)) AND LOWER(TRIM(w2.traducao))=LOWER(TRIM(w.traducao)) AND w2.dificuldade=w.dificuldade AND w2.categoria=w.categoria AND COALESCE(TRIM(w2.exemplo),'')=COALESCE(TRIM(w.exemplo),''))");
        if (difficulty) q.andWhere('w.dificuldade = :difficulty', { difficulty });
        if (activity === 'hangman' || activity === 'scramble') q.andWhere("w.nome REGEXP '^[A-Za-z]{3,20}$'").andWhere('LOWER(w.nome) <> REPEAT(LOWER(LEFT(w.nome, 1)), CHAR_LENGTH(w.nome))');
        word = await q.orderBy('s.acertos', 'ASC').addOrderBy('RAND()').getOne();
      }
      if (!word) return { round: null };
      const translation = activity === 'vocabulary' || activity === 'review';
      state = newRound(activity, { targetId: 'word-' + word.idWord, wordId: word.idWord, prompt: translation ? word.nome : 'Descubra a palavra em inglês', answer: translation ? word.traducao : word.nome.toLowerCase(), ...(translation ? { example: word.exemplo } : { hint: word.traducao }) });
    }
    const row = rounds.create({ id: randomUUID(), id_usuario: id, state });
    await rounds.save(row);
    return { round: publicRound(row.id, state), resumed:false };
    });
  }
  async action(id: number, roundId: string, seq: number, action: Action, value?: string) {
    return this.db.transaction(async manager => {
      const user=await lockUser(manager,id);
      const repo = manager.getRepository(PracticeRound);
      const row = await repo.findOne({ where: { id: roundId, id_usuario: id }, lock: { mode: 'pessimistic_write' } });
      if (!row) throw new NotFoundException('Rodada não encontrada.');
      if(row.state.status==="active" && row.updatedAt && Date.now()-row.updatedAt.getTime()>=ROUND_TTL_MS){
        row.state={...row.state,status:"cancelled"}; await repo.save(row); return publicRound(row.id,row.state);
      }
      const state = applyAction(row.state, seq, action, value);
      if (state === row.state) return publicRound(row.id, state);
      const events=practiceEvents(row.id,row.state,state);
      if(events.length){

        if (state.wordId && (state.activity === 'vocabulary' || state.activity === 'review') && (state.status==='won'||state.status==='lost')) {
          const statuses=manager.getRepository(UsuarioWordStatus);
          const status=await statuses.findOne({where:{usuario:{id_usuario:id},word:{idWord:state.wordId}}})??statuses.create({usuario:user,word:{idWord:state.wordId},acertos:0,erros:0,reviewStage:0});
          const now=new Date();
          if(state.activity==='review'&&(status.status_revisao!==1||(status.nextReviewAt&&status.nextReviewAt>now)))throw new ConflictException('Esta palavra já foi revisada. Inicie outra rodada.');
          const correct=state.status==='won';
          if(correct)status.acertos++;else status.erros++;
          const schedule=nextReview(status.reviewStage,correct,now);
          status.reviewStage=schedule.stage;status.nextReviewAt=schedule.date;status.status_revisao=1;
          await statuses.save(status);state.nextReviewAt=schedule.date.toISOString();
        }
        state.xp+=await appendEvents(manager,user,events);
      }
      row.state = state;
      await repo.save(row);
      return publicRound(row.id, state);
    });
  }
}
