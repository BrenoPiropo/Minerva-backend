import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DesafioDiario } from '../entities/desafio.entity';
import { UsuarioDesafio } from '../entities/usuario-desafio.entity';
import { DesafioService } from './desafio.service';
import { DesafioController } from './desafio.controller';
import { UsuarioModule } from '../usuario/usuario.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([DesafioDiario, UsuarioDesafio]),
    UsuarioModule,
  ],
  providers: [DesafioService],
  controllers: [DesafioController],
  exports: [DesafioService],
})
export class DesafioModule {}
