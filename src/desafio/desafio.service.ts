import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, IsNull, Not } from 'typeorm';
import { DesafioDiario } from '../entities/desafio.entity';
import { UsuarioDesafio } from '../entities/usuario-desafio.entity';
import { privateProfile } from '../usuario/usuario-response';
import { appendEvents, dailyStats, lockUser } from '../gamification/ledger';
import { dayKey } from '../gamification/rules';

export function challengeProgress(challenge:DesafioDiario,stats:Awaited<ReturnType<typeof dailyStats>>){
 const amount=challenge.tipo==='acertos'?stats.correct:challenge.tipo==='revisoes'?stats.reviews:challenge.tipo==='estudo'?stats.attempts:challenge.tipo==='xp'?stats.xp:0;
 return Math.min(challenge.objetivo_quantidade,amount);
}
@Injectable()
export class DesafioService {
 constructor(private readonly db:DataSource){}
 private async refreshProgress(manager:EntityManager,row:UsuarioDesafio,stats:Awaited<ReturnType<typeof dailyStats>>){
  if(!row.desafio.code||row.resgatado)return row;
  row.progresso_atual=challengeProgress(row.desafio,stats);
  row.concluido=row.progresso_atual>=row.desafio.objetivo_quantidade;
  return manager.getRepository(UsuarioDesafio).save(row);
 }
 async getDesafiosDoDia(id:number){
  return this.db.transaction(async manager=>{
   await lockUser(manager,id);
   const day=dayKey(),stats=await dailyStats(manager,id,day);
   const catalog=await manager.getRepository(DesafioDiario).find({where:{code:Not(IsNull())},order:{id_desafio:'ASC'}});
   const repo=manager.getRepository(UsuarioDesafio);
   const rows:UsuarioDesafio[]=[];
   for(const desafio of catalog){
    await manager.query('INSERT INTO usuario_desafio (id_usuario,id_desafio,data_desafio,progresso_atual,concluido,resgatado) VALUES (?,?,?,0,0,0) ON DUPLICATE KEY UPDATE id_usuario=id_usuario',[id,desafio.id_desafio,day]);
    const row=await repo.findOne({where:{usuario:{id_usuario:id},desafio:{id_desafio:desafio.id_desafio},data_desafio:day},relations:['desafio']});
    if(!row)throw new NotFoundException('Desafio indisponível.');
    rows.push(await this.refreshProgress(manager,row,stats));
   }
   return rows;
  });
 }
 async resgatarRecompensa(id:number,challengeId:number){
  return this.db.transaction(async manager=>{
   const user=await lockUser(manager,id);
   const repo=manager.getRepository(UsuarioDesafio);
   const row=await repo.findOne({where:{id_usuario_desafio:challengeId,usuario:{id_usuario:id}},relations:['desafio'],lock:{mode:'pessimistic_write'}});
   if(!row)throw new NotFoundException('Desafio não encontrado para esta conta.');
   const response=(alreadyClaimed:boolean)=>({message:alreadyClaimed?'Recompensa já resgatada.':`Recompensa de +${row.desafio.xp_recompensa} XP confirmada!`,xp_recompensa:row.desafio.xp_recompensa,alreadyClaimed,usuario:privateProfile(user)});
   if(row.resgatado)return response(true);
   if(row.data_desafio>dayKey())throw new BadRequestException('Desafio ainda não disponível.');
   if(row.desafio.code)await this.refreshProgress(manager,row,await dailyStats(manager,id,row.data_desafio));
   if(!row.concluido)throw new BadRequestException('O desafio ainda não foi concluído.');
   await appendEvents(manager,user,[{event_key:'reward:'+row.id_usuario_desafio,activity:'challenge',kind:'reward',source_id:String(row.id_usuario_desafio),attempts:0,correct:0,xp:row.desafio.xp_recompensa}]);
   row.resgatado=true;await repo.save(row);
   return response(false);
  });
 }
}
