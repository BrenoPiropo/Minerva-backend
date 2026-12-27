import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioLearning } from '../entities/usuario-learning.entity';
import { LearningService } from './learning.service';
import { LearningController } from './learning.controller';
@Module({
  imports: [TypeOrmModule.forFeature([UsuarioLearning])],
  providers: [LearningService],
  controllers: [LearningController],
})
export class LearningModule {}
