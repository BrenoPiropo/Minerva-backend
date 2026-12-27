import { Controller, Get, Post, Param, ParseIntPipe } from '@nestjs/common';
import { DesafioService } from './desafio.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';

@Controller('desafios')
export class DesafioController {
  constructor(private readonly desafioService: DesafioService) {}

  @Get('diarios')
  getDesafiosDoDia(@CurrentUser() user: Usuario) {
    return this.desafioService.getDesafiosDoDia(user.id_usuario);
  }

  @Post('resgatar/:id')
  resgatarRecompensa(@CurrentUser() user: Usuario, @Param('id',ParseIntPipe) id: number) {
    return this.desafioService.resgatarRecompensa(user.id_usuario, id);
  }
}
