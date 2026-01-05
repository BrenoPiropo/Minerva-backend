import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { StatusService } from './status.service';
import { UpdateStatusDto } from './dto/update-status.dto';

@Controller('status')
export class StatusController {
  constructor(private readonly statusService: StatusService) {}

  @Post('registrar')
  registrarProgresso(@Body() dto: UpdateStatusDto) {
    return this.statusService.atualizarProgresso(dto);
  }

  @Get('revisao/:usuarioId')
  buscarRevisao(@Param('usuarioId') usuarioId: string) {
    return this.statusService.getPalavrasParaRevisao(+usuarioId);
  }
}