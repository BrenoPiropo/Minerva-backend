import { LearningService } from './learning.service';
import { emptyLearning, LearningState } from './learning.model';
import { LESSONS } from './catalog';
import { Usuario } from '../entities/usuario.entity';
import { LearningEvent } from '../entities/learning-event.entity';
import { UsuarioLearning } from '../entities/usuario-learning.entity';
test('learning transaction locks the authenticated account row and preserves existing progress', async () => {
  const rows = new Map<number, { id_usuario: number; state: LearningState }>();
  const repo = {
    findOneBy: jest.fn(async ({ id_usuario }) =>
      structuredClone(rows.get(id_usuario) ?? null),
    ),
    findOne: jest.fn(async ({ where: { id_usuario } }) =>
      structuredClone(rows.get(id_usuario) ?? null),
    ),
    save: jest.fn(async (row) => {
      rows.set(row.id_usuario, structuredClone(row));
      return row;
    }),
  };
  const user={id_usuario:11,xp_total:0,nivel:'1',ofensiva_atual:0,maior_ofensiva:0,ultima_atividade:null};
  const userRepo={findOne:jest.fn().mockResolvedValue(user),save:jest.fn()};
  const events=new Map();
  const eventRepo={findOneBy:jest.fn(async ({event_key})=>events.get(event_key)),insert:jest.fn(async e=>events.set(e.event_key,e))};
  const manager = {
    query: jest.fn(async (_sql, params) => {
      const id = params[0];
      if (!rows.has(id))
        rows.set(id, { id_usuario: id, state: emptyLearning() });
    }),
    getRepository: jest.fn(entity=>entity===Usuario?userRepo:entity===LearningEvent?eventRepo:repo),
  };
  const db = { transaction: jest.fn(async (work) => work(manager)) };
  const svc = new LearningService(repo as any, db as any);
  const l = LESSONS[0],
    q = l.questions[0];
  await svc.answer(11, l.id, { questionId: q.id, option: q.correct });
  expect(userRepo.findOne.mock.invocationCallOrder[0]).toBeLessThan(manager.query.mock.invocationCallOrder[0]);
  expect(repo.findOne).toHaveBeenCalledWith({
    where: { id_usuario: 11 },
    lock: { mode: 'pessimistic_write' },
  });
  expect(manager.getRepository).toHaveBeenCalledWith(UsuarioLearning);
  expect((await svc.detail(11, l.id)).lesson.answered).toBe(1);
  expect((await svc.detail(22, l.id)).lesson.answered).toBe(0);
  await svc.answer(11, l.id, { questionId: q.id, option: q.correct });
  expect((await svc.detail(11, l.id)).lesson.answered).toBe(1);
  expect(db.transaction).toHaveBeenCalledTimes(2);expect(user.xp_total).toBe(10);expect(eventRepo.insert).toHaveBeenCalledTimes(1);
});
