import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioWordStatus } from '../entities/status.entity';
import { StatusService } from './status.service';
import { StatusController } from './status.controller';
import { UsuarioModule } from 'src/usuario/usuario.module';

@Module({
  imports: [TypeOrmModule.forFeature([UsuarioWordStatus]), UsuarioModule],
  providers: [StatusService],
  controllers: [StatusController],
})
export class StatusModule {}