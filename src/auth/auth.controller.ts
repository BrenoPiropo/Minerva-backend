import {AdminGuard} from './guards/admin.guard';
import {IssuePasswordResetDto,ResetPasswordDto} from './dto/password-reset.dto';
import { Throttle } from '@nestjs/throttler';
import { Controller, Post, Body, Get, UseGuards, Header, Req } from '@nestjs/common';
import type { Request } from 'express';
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
  login(@Body() dto: LoginDto,@Req() req:Request) {
    return this.authService.login(dto,req.ip);
  }

  @Public()
  @Throttle({default:{limit:30,ttl:60000}})
  @Post('register')
  register(@Body() dto: CreateUsuarioDto,@Req() req:Request) {
    return this.authService.register(dto,req.ip);
  }

  @UseGuards(AdminGuard)
  @Throttle({default:{limit:5,ttl:60000}})
  @Header('Cache-Control','no-store')
  @Post('admin/password-reset')
  issueReset(@Body() dto:IssuePasswordResetDto){return this.authService.issuePasswordReset(dto.email);}
  @Public()
  @Throttle({default:{limit:5,ttl:60000}})
  @Header('Cache-Control','no-store')
  @Post('password-reset')
  resetPassword(@Body() dto:ResetPasswordDto){return this.authService.resetPassword(dto.code,dto.senha);}
  @Post('logout')
  logout(@CurrentUser() user:Usuario){return this.authService.logout(user.id_usuario);}
  @Get('me')
  getProfile(@CurrentUser() user: Usuario) {
    return privateProfile(user);
  }
}
