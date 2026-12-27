import { DataSource } from 'typeorm';
import { DesafioService,challengeProgress } from './desafio.service';
import { Usuario } from '../entities/usuario.entity';
import { UsuarioDesafio } from '../entities/usuario-desafio.entity';
import { DesafioDiario } from '../entities/desafio.entity';
import { LearningEvent } from '../entities/learning-event.entity';
import { dayKey } from '../gamification/rules';
describe('Transactional reward claims',()=>{
 it('uses confirmed attempts, correct and reviews for separate goals',()=>{
  const stats={attempts:10,correct:5,reviews:2,xp:100};
  for(const [tipo,value] of [['acertos',5],['estudo',6],['revisoes',2],['xp',6]])expect(challengeProgress({tipo,objetivo_quantidade:6} as DesafioDiario,stats)).toBe(value);
 });
 it('checks eligibility and ownership and rewards once even on retry',async()=>{
  const user={id_usuario:7,xp_total:90,nivel:'1',ofensiva_atual:0,maior_ofensiva:0,ultima_atividade:null};
  const row={id_usuario_desafio:3,data_desafio:dayKey(),concluido:false,resgatado:false,progresso_atual:0,desafio:{code:'daily-correct-v1',tipo:'acertos',objetivo_quantidade:5,xp_recompensa:30}};
  const users={findOne:jest.fn().mockResolvedValue(user),save:jest.fn()};
  const challenges={findOne:jest.fn(async ({where})=>where.usuario.id_usuario===7?row:null),save:jest.fn(async x=>x)};
  const ledger=new Map();
  const events={findBy:jest.fn().mockResolvedValue([]),findOneBy:jest.fn(async ({event_key})=>ledger.get(event_key)),insert:jest.fn(async e=>ledger.set(e.event_key,e))};
  const repositories=new Map<any,any>([[Usuario,users],[UsuarioDesafio,challenges],[LearningEvent,events]]);
  const manager={getRepository:(entity:any)=>repositories.get(entity)};
  const db={transaction:jest.fn(fn=>fn(manager))} as unknown as DataSource;
  const service=new DesafioService(db);
  await expect(service.resgatarRecompensa(8,3)).rejects.toThrow('Desafio não encontrado');
  await expect(service.resgatarRecompensa(7,3)).rejects.toThrow('ainda não');
  events.findBy.mockResolvedValue([{kind:'answer',activity:'lesson',attempts:5,correct:5,xp:50}]);
  expect(await service.resgatarRecompensa(7,3)).toMatchObject({alreadyClaimed:false,xp_recompensa:30,usuario:{xp_total:120,nivel:'2'}});
  expect(await service.resgatarRecompensa(7,3)).toMatchObject({alreadyClaimed:true,usuario:{xp_total:120}});
  expect(events.insert).toHaveBeenCalledTimes(1);
  expect(users.save).toHaveBeenCalledTimes(1);
  expect(row.resgatado).toBe(true);
  expect(users.findOne).toHaveBeenCalledWith({where:{id_usuario:7},lock:{mode:'pessimistic_write'}});
 });
});
