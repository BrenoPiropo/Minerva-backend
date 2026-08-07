import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

import { Usuario } from './entities/usuario.entity';
import { Word } from './entities/word.entity';
import { UsuarioWordStatus } from './entities/status.entity';
import { DesafioDiario } from './entities/desafio.entity';
import { UsuarioDesafio } from './entities/usuario-desafio.entity';

import { UsuarioModule } from './usuario/usuario.module';
import { WordModule } from './word/word.module';
import { StatusModule } from './status/status.module';
import { AuthModule } from './auth/auth.module';
import { DesafioModule } from './desafio/desafio.module';
import { NotificationModule } from './notification/notification.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 3306),
        username: configService.get<string>('DB_USERNAME', 'root'),
        password: configService.get<string>('DB_PASSWORD', 'Minerva123'),
        database: configService.get<string>('DB_DATABASE', 'minerva_db'),
        entities: [Usuario, Word, UsuarioWordStatus, DesafioDiario, UsuarioDesafio],
        synchronize: true, // Sincroniza automaticamente a estrutura das tabelas e novas colunas
      }),
    }),
    AuthModule,
    UsuarioModule,
    WordModule,
    StatusModule,
    DesafioModule,
    NotificationModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}