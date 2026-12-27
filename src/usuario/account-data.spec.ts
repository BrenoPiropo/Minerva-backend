import {Repository} from 'typeorm';
import * as bcrypt from 'bcrypt';
import {Usuario} from '../entities/usuario.entity';
import {UsuarioService} from './usuario.service';
describe('Account data service',()=>{
 const fixture=async()=>{
  const user={id_usuario:7,nome:'Fixture',email:'a@example.test',senha:await bcrypt.hash('test-password',4),push_token:'private-device',session_version:4,xp_total:10,daily_goal_xp:50};
  const repo={findOneBy:jest.fn().mockResolvedValue(user),findOne:jest.fn().mockResolvedValue(user),delete:jest.fn()};
  const manager={getRepository:jest.fn(()=>repo),query:jest.fn(async (sql:string,_params:number[])=>sql.includes('FROM practice_round')?[{id:'round',state:{activity:'charade',status:'active',answer:'private-answer',attempts:0,correct:0,xp:0}}]:[])};
  const service=new UsuarioService({manager:{transaction:(fn:(m:typeof manager)=>unknown)=>fn(manager)}} as unknown as Repository<Usuario>);
  return {user,repo,manager,service};
 };
 it('uses only own data and excludes secrets and round answer keys',async()=>{
  const {service,manager,user}=await fixture();
  const data=await service.exportAccount(7);
  expect(data.profile).toMatchObject({id_usuario:7,email:user.email});
  expect(data.profile).not.toHaveProperty('senha');
  expect(JSON.stringify(data)).not.toContain('private-device');
  expect(JSON.stringify(data)).not.toContain('private-answer');
  expect(JSON.stringify(data)).not.toContain(user.senha);
  expect(manager.query).toHaveBeenCalledTimes(6);
  for(const call of manager.query.mock.calls)expect(call[1]).toEqual([7]);
 });
 it('requires password before deleting private rows and the owning account',async()=>{
  const {service,manager,repo}=await fixture();
  await expect(service.deleteAccount(7,'wrong')).rejects.toThrow();
  expect(repo.delete).not.toHaveBeenCalled();
  expect(manager.query).not.toHaveBeenCalled();
  expect(await service.deleteAccount(7,'test-password')).toEqual({deleted:true});
  expect(manager.query).toHaveBeenCalledWith('DELETE FROM usuario_word_status WHERE fk_usuario=?',[7]);
  expect(repo.delete).toHaveBeenCalledWith({id_usuario:7});
 });
});