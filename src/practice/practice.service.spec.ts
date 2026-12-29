import { DataSource } from 'typeorm';
import { PracticeService, dueWhere } from './practice.service';
import { PracticeRound } from '../entities/practice-round.entity';
import { Usuario } from '../entities/usuario.entity';
import { UsuarioWordStatus } from '../entities/status.entity';
import { LearningEvent } from '../entities/learning-event.entity';
import { createGame } from './games';
import { newRound } from './round';
describe('Practice transactional persistence', () => {
  it('uses authenticated ownership, persists real vocabulary results and does not reward duplicate actions', async () => {
    const round = { id:'r', id_usuario: 7, state: newRound('vocabulary',{targetId:'word-42',wordId:42,prompt:'Water',answer:'Água'}) };
    const user = { id_usuario:7,xp_total:90,nivel:'1',ofensiva_atual:0,maior_ofensiva:0,ultima_atividade:null };
    const rounds = {findOne:jest.fn(async ({where})=>where.id_usuario===7?round:null),save:jest.fn()};
    const users = {findOne:jest.fn().mockResolvedValue(user),save:jest.fn()};
    const statuses = {findOne:jest.fn().mockResolvedValue(null),create:jest.fn(v=>v),save:jest.fn()};
    const capQuery={select:jest.fn().mockReturnThis(),where:jest.fn().mockReturnThis(),andWhere:jest.fn().mockReturnThis(),getRawOne:jest.fn().mockResolvedValue({total:'0'})};
    const ledger={createQueryBuilder:jest.fn(()=>capQuery),findOneBy:jest.fn().mockResolvedValue(null),insert:jest.fn()};
    const repos = new Map<any,any>([[PracticeRound,rounds],[Usuario,users],[UsuarioWordStatus,statuses],[LearningEvent,ledger]]);
    const manager = {getRepository:(entity:any)=>repos.get(entity)};
    const db = {transaction:jest.fn(fn=>fn(manager))} as unknown as DataSource;
    const service = new PracticeService(db);
    await expect(service.action(8,'r',0,'answer','agua')).rejects.toThrow('Rodada não encontrada');
    const result = await service.action(7,'r',0,'answer','agua');
    expect(result).toMatchObject({ correct:1,xp:10, status:'won' });
    expect(statuses.save).toHaveBeenCalledWith(expect.objectContaining({word:{idWord:42},acertos:1,reviewStage:1}));
    expect(user).toMatchObject({xp_total:100,nivel:'2'});
    expect(await service.action(7,'r',0,'answer','agua')).toEqual(result);
    expect(statuses.save).toHaveBeenCalledTimes(1);expect(ledger.insert).toHaveBeenCalledTimes(1);
    expect(users.save).toHaveBeenCalledTimes(1);
    expect(rounds.findOne).toHaveBeenLastCalledWith(expect.objectContaining({where:{id:'r',id_usuario:7},lock:{mode:'pessimistic_write'}}));
  });
  it('persists empty timed-out rush without granting streak or XP', async () => {
    const round = { id:'r', id_usuario:7, state:createGame('rush',false,Date.now()-61000) };
    const rounds = {findOne:jest.fn().mockResolvedValue(round),save:jest.fn()};
    const getRepository=jest.fn(entity=>{if(entity===Usuario)return {findOne:jest.fn().mockResolvedValue({id_usuario:7})};if(entity!==PracticeRound)throw new Error('No rewards for empty gameplay');return rounds;});
    const db={transaction:jest.fn(fn=>fn({getRepository}))} as unknown as DataSource;
    const service=new PracticeService(db);
    expect(await service.action(7,'r',0,'finish')).toMatchObject({status:'lost',attempts:0,correct:0,xp:0,game:{endReason:'timeout'}});
    expect(rounds.save).toHaveBeenCalledTimes(1);
    expect(getRepository).toHaveBeenCalledTimes(2);
  });
  it('uses a daily due queue scoped to the account, including older mistakes',()=>{
    for(const where of dueWhere(7)) expect(where).toMatchObject({usuario:{id_usuario:7},status_revisao:1});
  });
});

test('expires abandoned rounds without rewards',async()=>{
 const row={id:'r',id_usuario:7,updatedAt:new Date(Date.now()-25*3600000),state:newRound('charade',{targetId:'x',prompt:'A clue',answer:'book'})};
 const rounds={findOne:jest.fn().mockResolvedValue(row),save:jest.fn()};
 const db={transaction:jest.fn(fn=>fn({getRepository:(entity:any)=>{if(entity===Usuario)return {findOne:jest.fn().mockResolvedValue({id_usuario:7})};if(entity!==PracticeRound)throw new Error('Unexpected reward');return rounds;}}))} as unknown as DataSource;
 const result=await new PracticeService(db).action(7,'r',0,'answer','book');
 expect(result).toMatchObject({status:'cancelled',xp:0});
 expect(result).not.toHaveProperty('answer');
 expect(rounds.save).toHaveBeenCalledTimes(1);
});
test('resumes an owned active round and cancels duplicate or expired rounds without awarding XP',async()=>{
 const active={id:'active',id_usuario:7,updatedAt:new Date(),state:newRound('charade',{targetId:'a',prompt:'Clue',answer:'book'})};
 const expired={id:'expired',id_usuario:7,updatedAt:new Date(Date.now()-25*3600000),state:newRound('charade',{targetId:'b',prompt:'Clue',answer:'pen'})};
 const qb={where:jest.fn().mockReturnThis(),andWhere:jest.fn().mockReturnThis(),orderBy:jest.fn().mockReturnThis(),addOrderBy:jest.fn().mockReturnThis(),getMany:jest.fn().mockResolvedValue([active,expired])};
 const rounds={createQueryBuilder:jest.fn(()=>qb),save:jest.fn()};
 const db={transaction:jest.fn(fn=>fn({getRepository:(entity:any)=>entity===Usuario?{findOne:jest.fn().mockResolvedValue({id_usuario:7})}:rounds}))} as unknown as DataSource;
 const result=await new PracticeService(db).start(7,'charade');
 expect(result).toMatchObject({resumed:true,round:{id:'active',status:'active'}});
 expect(qb.where).toHaveBeenCalledWith('r.id_usuario = :id',{id:7});
 expect(rounds.save).toHaveBeenCalledWith(expect.objectContaining({id:'expired',state:expect.objectContaining({status:'cancelled',xp:0})}));
});