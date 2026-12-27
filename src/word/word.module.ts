// src/word/word.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Word } from '../entities/word.entity';
import { WordService } from './word.service';
import { WordController } from './word.controller';
import { AdminGuard } from '../auth/guards/admin.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Word])],
  providers: [WordService, AdminGuard],
  controllers: [WordController],
})
export class WordModule {}
