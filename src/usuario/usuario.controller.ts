import { Controller, Get, Param, Post, Body } from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';

@Controller('usuarios')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Post()
  criar(@Body() dto: CreateUsuarioDto) {
    return this.usuarioService.create(dto);
  }

  @Get('ranking')
  buscarRanking() {
    return this.usuarioService.getRanking();
  }

  @Get(':id')
  buscarUm(@Param('id') id: string) {
    return this.usuarioService.findOne(+id);
  }
  @Post('login')
login(@Body() body: any) {
  return this.usuarioService.login(body.email, body.senha);
}
}