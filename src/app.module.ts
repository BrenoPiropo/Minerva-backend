import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from './entities/usuario.entity';
import { Word } from './entities/word.entity';
import { UsuarioWordStatus } from './entities/status.entity';

import { UsuarioModule } from './usuario/usuario.module';
import { WordModule } from './word/word.module';
import { StatusModule } from './status/status.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: 'localhost',
      port: 3306,
      username: 'root',
      password: 'Minerva123', 
      database: 'minerva_db',
      entities: [Usuario, Word, UsuarioWordStatus],
      synchronize: false,
    }),
    UsuarioModule, 
    WordModule,
    StatusModule
  ],
})
export class AppModule {}