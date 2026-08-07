import { Controller, Get, Param, Post, Body, Inject, forwardRef } from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { Public } from '../auth/decorators/public.decorator';
import { AuthService } from '../auth/auth.service';
import { LoginDto } from '../auth/dto/login.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';

@Controller('usuarios')
export class UsuarioController {
  constructor(
    private readonly usuarioService: UsuarioService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
  ) {}

  @Public()
  @Post()
  criar(@Body() dto: CreateUsuarioDto) {
    return this.usuarioService.create(dto);
  }

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Get('ranking')
  buscarRanking() {
    return this.usuarioService.getRanking();
  }

  @Post('ofensiva')
  registrarOfensiva(@CurrentUser() user: Usuario) {
    return this.usuarioService.registrarAtividade(user.id_usuario);
  }

  @Post('push-token')
  salvarPushToken(@CurrentUser() user: Usuario, @Body('token') token: string) {
    return this.usuarioService.salvarPushToken(user.id_usuario, token);
  }

  @Get(':id')
  buscarUm(@Param('id') id: string) {
    return this.usuarioService.findOne(+id);
  }
}