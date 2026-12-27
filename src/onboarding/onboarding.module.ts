import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsuarioOnboarding } from '../entities/usuario-onboarding.entity';
import { OnboardingService } from './onboarding.service';
import { OnboardingController } from './onboarding.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UsuarioOnboarding])],
  providers: [OnboardingService],
  controllers: [OnboardingController],
})
export class OnboardingModule {}
