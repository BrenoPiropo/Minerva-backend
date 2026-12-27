import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  ForbiddenException,
  GoneException,
  ParseIntPipe,
} from '@nestjs/common';
import { StatusService } from './status.service';
import { UpdateStatusDto } from './dto/update-status.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';

@Controller('status')
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

  @Post('registrar')
  registrarProgresso(
    @CurrentUser() user: Usuario,
    @Body() dto: UpdateStatusDto,
  ) {
    if (dto.id_usuario != null && dto.id_usuario !== user.id_usuario) {
      throw new ForbiddenException();
    }
    throw new GoneException('Atualize o app para registrar respostas em /practice/rounds.');
  }

  @Get('revisao')
  buscarMinhaRevisao(@CurrentUser() user: Usuario) {
    return this.statusService.getPalavrasParaRevisao(user.id_usuario);
  }

  @Get('revisao/:usuarioId')
  buscarRevisao(
    @CurrentUser() user: Usuario,
    @Param('usuarioId', ParseIntPipe) usuarioId: number,
  ) {
    if (usuarioId !== user.id_usuario) throw new ForbiddenException();
    return this.statusService.getPalavrasParaRevisao(user.id_usuario);
  }
}
