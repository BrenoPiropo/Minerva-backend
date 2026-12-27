import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsuarioService } from './usuario.service';
import { Repository } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';
test('profile accepts trimmed name but rejects blank, number and extra fields',async()=>{
 const options={enableImplicitConversion:true};
 const valid=plainToInstance(UpdateProfileDto,{nome:'  Breno  '},options);
 expect(valid.nome).toBe('Breno');expect(await validate(valid)).toHaveLength(0);
 for(const body of [{nome:' '},{nome:3},{nome:'x'.repeat(256)},{nome:'A',xp_total:999}])expect((await validate(plainToInstance(UpdateProfileDto,body,options),{whitelist:true,forbidNonWhitelisted:true})).length).toBeGreaterThan(0);
});
test('name update changes only the account name',async()=>{
 const repo={update:jest.fn(),findOneBy:jest.fn().mockResolvedValue({id_usuario:5,nome:'Ana',xp_total:70})};
 const service=new UsuarioService(repo as unknown as Repository<Usuario>);
 expect(await service.updateName(5,' Ana ')).toMatchObject({xp_total:70});
 expect(repo.update).toHaveBeenCalledWith(5,{nome:'Ana'});
 await expect(service.updateName(5,'')).rejects.toThrow();
});
