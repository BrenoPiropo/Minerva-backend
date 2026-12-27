import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from '../entities/usuario.entity';
import { NotificationService } from './notification.service';
import { NotificationController } from './notification.controller';
import { AdminGuard } from '../auth/guards/admin.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario])],
  providers: [NotificationService, AdminGuard],
  controllers: [NotificationController],
  exports: [NotificationService],
})
export class NotificationModule {}
