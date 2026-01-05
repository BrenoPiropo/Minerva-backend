import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from '../entities/usuario.entity';
import { UsuarioService } from './usuario.service';
import { UsuarioController } from './usuario.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario]),UsuarioModule], // Libera o Repository para o Service
  providers: [UsuarioService],
  controllers: [UsuarioController],
  exports: [UsuarioService], // Exportamos caso o módulo de Status precise dele depois
})
export class UsuarioModule {}