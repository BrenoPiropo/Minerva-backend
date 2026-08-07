import { Controller, Post } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { Public } from '../auth/decorators/public.decorator';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Public()
  @Post('lembrete-ofensiva')
  dispararLembretes() {
    return this.notificationService.notificarOfensivasEmRisco();
  }
}
