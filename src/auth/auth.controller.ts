import { Throttle } from '@nestjs/throttler';
import { Controller, Post, Body, Get } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { CreateUsuarioDto } from '../usuario/dto/create-usuario.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';
import { privateProfile } from '../usuario/usuario-response';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({default:{limit:10,ttl:60000}})
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Throttle({default:{limit:30,ttl:60000}})
  @Post('register')
  register(@Body() dto: CreateUsuarioDto) {
    return this.authService.register(dto);
  }

  @Post('logout')
  logout(@CurrentUser() user:Usuario){return this.authService.logout(user.id_usuario);}
  @Get('me')
  getProfile(@CurrentUser() user: Usuario) {
    return privateProfile(user);
  }
}
