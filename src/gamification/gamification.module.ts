import { ProgressController, ProgressService } from './progress';
import { BadRequestException, Body, Controller, Get, Injectable, Module, Patch } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { DataSource, MoreThanOrEqual } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';
import { LearningEvent } from '../entities/learning-event.entity';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { dailyStats, lockUser } from './ledger';
import { dayKey, effectiveStreak, GOALS, levelFor } from './rules';
class GoalDto { @IsIn(GOALS) goalXp:number; }
@Injectable()
export class GamificationService {
 constructor(private readonly db:DataSource){}
 async summary(id:number,goalXp?:number){
  if(goalXp!==undefined&&!(GOALS as readonly number[]).includes(goalXp))throw new BadRequestException('Meta inválida.');
  return this.db.transaction(async manager=>{
   const user=await lockUser(manager,id);
   if(goalXp!==undefined){user.daily_goal_xp=goalXp;await manager.getRepository(Usuario).save(user);}
   const now=new Date(),today=dayKey(now);
   const daily=await dailyStats(manager,id,today);
   const events=await manager.getRepository(LearningEvent).find({where:{id_usuario:id,day:MoreThanOrEqual(dayKey(new Date(now.getTime()-29*86400000))),kind:'answer'},select:{day:true,attempts:true}});
   const activeDays=[...new Set(events.filter(e=>e.attempts>0).map(e=>e.day))].sort();
   const level=levelFor(user.xp_total);
   return {day:today,timezone:'UTC',goalXp:user.daily_goal_xp,daily,xpTotal:user.xp_total,level,levelXp:user.xp_total%100,nextLevelXp:100,streak:effectiveStreak(user,today),bestStreak:user.maior_ofensiva,activeDays};
  });
 }
}
@Controller('gamification')
export class GamificationController{
 constructor(private readonly service:GamificationService){}
 @Get('me') summary(@CurrentUser() user:Usuario){return this.service.summary(user.id_usuario);}
 @Patch('goal') goal(@CurrentUser() user:Usuario,@Body() dto:GoalDto){return this.service.summary(user.id_usuario,dto.goalXp);}
}
@Module({controllers:[GamificationController,ProgressController],providers:[GamificationService,ProgressService]})
export class GamificationModule{}
