import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { LearningEvent } from '../entities/learning-event.entity';
import { appendEvents,lockUser } from '../gamification/ledger';
import { lessonEvents } from '../gamification/rules';
import { UsuarioLearning } from '../entities/usuario-learning.entity';
import { CATALOG_VERSION } from './catalog';
import {
  answerLesson,
  catalogState,
  emptyLearning,
  findLesson,
  lessonDetail,
  LearningState, reviewQuestions, answerReview,
} from './learning.model';
import { AnswerLessonDto } from './learning.dto';
@Injectable()
export class LearningService {
  constructor(
    @InjectRepository(UsuarioLearning)
    private readonly repository: Repository<UsuarioLearning>,
    private readonly db: DataSource,
  ) {}
  private checked(state: LearningState) {
    if (state.version !== CATALOG_VERSION)
      throw new ConflictException(
        'A versão do catálogo mudou. O progresso precisa ser migrado.',
      );
    return state;
  }
  private async read(id: number) {
    return this.checked(
      (await this.repository.findOneBy({ id_usuario: id }))?.state ??
        emptyLearning(),
    );
  }
  async catalog(id: number) {
    return catalogState(await this.read(id));
  }
  async review(id:number){return {questions:reviewQuestions(await this.read(id))};}
  async reviewAnswer(id:number,dto:AnswerLessonDto){
    return this.db.transaction(async manager=>{
      await lockUser(manager,id);
      const repo=manager.getRepository(UsuarioLearning);
      const row=await repo.findOne({where:{id_usuario:id},lock:{mode:'pessimistic_write'}});
      const state=this.checked(row?.state??emptyLearning());
      const feedback=answerReview(state,dto.questionId,dto.option);
      if(feedback.correct&&row)await repo.save(row);
      return feedback;
    });
  }
  async detail(id: number, lesson: string) {
    return lessonDetail(await this.read(id), lesson);
  }
  async answer(id: number, lesson: string, dto: AnswerLessonDto) {
    findLesson(lesson);
    // Lock the account before the FK insert to avoid concurrent shared-to-exclusive lock upgrades.
    return this.db.transaction(async (manager) => {
      const user=await lockUser(manager,id);
      await manager.query(
        'INSERT INTO usuario_learning (id_usuario,state) VALUES (?,?) ON DUPLICATE KEY UPDATE id_usuario=id_usuario',
        [id, JSON.stringify(emptyLearning())],
      );
      const repo = manager.getRepository(UsuarioLearning);
      const row = await repo.findOne({
        where: { id_usuario: id },
        lock: { mode: 'pessimistic_write' },
      });
      const existed=!!row.state.lessons[lesson]?.some(a=>a.questionId===dto.questionId);
      const result = answerLesson(
        this.checked(row.state),
        lesson,
        dto.questionId,
        dto.option,
      );
      const events=lessonEvents(CATALOG_VERSION,lesson,dto.questionId,result.feedback.correct,findLesson(lesson).questions.at(-1)?.id===dto.questionId);
      let xpEarned=0;
      if(!existed){
        xpEarned=await appendEvents(manager,user,events);
        await repo.save(row);
      }else{
        for(const event of events){
          const saved=await manager.getRepository(LearningEvent).findOneBy({id_usuario:id,event_key:event.event_key});
          xpEarned+=saved?.xp??0;
        }
      }
      return {...result,feedback:{...result.feedback,xpEarned}};
    });
  }
}
