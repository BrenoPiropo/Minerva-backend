import { Controller, Post, UseGuards, GoneException } from '@nestjs/common';
import { AdminGuard } from '../auth/guards/admin.guard';
@Controller('notifications')
export class NotificationController {
  @UseGuards(AdminGuard)
  @Post('lembrete-ofensiva')
  dispararLembretes() {
    throw new GoneException('Envio remoto de lembretes desativado ate a implementacao de notificacoes opcionais.');
  }
}
