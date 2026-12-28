import { GamificationModule } from './gamification/gamification.module';
import { PracticeModule } from './practice/practice.module';
import { LearningModule } from './learning/learning.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

import { UsuarioModule } from './usuario/usuario.module';
import { WordModule } from './word/word.module';
import { StatusModule } from './status/status.module';
import { AuthModule } from './auth/auth.module';
import { DesafioModule } from './desafio/desafio.module';
import { NotificationModule } from './notification/notification.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { validateEnvironment } from './config/environment';
import { databaseOptions } from './config/database';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      validate: validateEnvironment,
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
      useFactory: (configService: ConfigService) =>
        databaseOptions((key) => configService.get(key)),
    }),
    AuthModule,
    UsuarioModule,
    WordModule,
    StatusModule,
    DesafioModule,
    NotificationModule,
    OnboardingModule,
    LearningModule,
    PracticeModule,
    GamificationModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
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
