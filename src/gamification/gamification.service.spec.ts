import {DataSource} from 'typeorm';
import {GamificationService} from './gamification.module';
import {Usuario} from '../entities/usuario.entity';
import {LearningEvent} from '../entities/learning-event.entity';
import {dayKey} from './rules';
test('summary reads only account events, preserves confirmed balance and validates goal',async()=>{
 const user={id_usuario:7,xp_total:135,nivel:'2',daily_goal_xp:50,ultima_atividade:null,ofensiva_atual:0,maior_ofensiva:0};
 const users={findOne:jest.fn().mockResolvedValue(user),save:jest.fn()};
 const events={findBy:jest.fn().mockResolvedValue([{kind:'answer',activity:'review',xp:10,attempts:1,correct:1},{kind:'reward',activity:'challenge',xp:30,attempts:0,correct:0}]),find:jest.fn().mockResolvedValue([{day:dayKey(),attempts:1},{day:dayKey(),attempts:2}])};
 const db={transaction:jest.fn(fn=>fn({getRepository:(entity:any)=>entity===Usuario?users:entity===LearningEvent?events:null}))} as unknown as DataSource;
 const svc=new GamificationService(db);
 await expect(svc.summary(7,500)).rejects.toThrow('Meta inválida');
 expect(await svc.summary(7,100)).toMatchObject({goalXp:100,timezone:'UTC',xpTotal:135,level:2,levelXp:35,daily:{xp:10,attempts:1,correct:1,reviews:1},activeDays:[dayKey()]});
 expect(events.findBy).toHaveBeenCalledWith({id_usuario:7,day:dayKey()});
 expect(users.save).toHaveBeenCalledTimes(1);
});
