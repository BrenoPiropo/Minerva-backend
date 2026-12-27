import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';
import { SaveOnboardingDto } from './onboarding.dto';
import { OnboardingService } from './onboarding.service';

@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly service: OnboardingService) {}
  @Get()
  get(@CurrentUser() user: Usuario) {
    return this.service.get(user.id_usuario);
  }
  @Put()
  save(@CurrentUser() user: Usuario, @Body() dto: SaveOnboardingDto) {
    return this.service.save(user.id_usuario, dto);
  }
}
