import { DeleteAccountDto } from './dto/delete-account.dto';
import { Throttle } from '@nestjs/throttler';
import { UpdateProfileDto } from './dto/update-profile.dto';
import {
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Delete,
  Body,
  Req,
  Header,
  Inject,
  forwardRef,
  ForbiddenException,
  GoneException,
  ParseIntPipe,
} from '@nestjs/common';
import type { Request } from 'express';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { Public } from '../auth/decorators/public.decorator';
import { AuthService } from '../auth/auth.service';
import { LoginDto } from '../auth/dto/login.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';
import { privateProfile } from './usuario-response';

@Controller('usuarios')
export class UsuarioController {
  constructor(
    private readonly usuarioService: UsuarioService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
  ) {}

  @Public()
  @Throttle({default:{limit:30,ttl:60000}})
  @Post()
  async criar(@Body() dto: CreateUsuarioDto,@Req() req:Request) {
    return (await this.authService.register(dto,req.ip)).usuario;
  }

  @Public()
  @Throttle({default:{limit:10,ttl:60000}})
  @Post('login')
  login(@Body() dto: LoginDto,@Req() req:Request) {
    return this.authService.login(dto,req.ip);
  }

  @Get('ranking')
  buscarRanking() {
    return this.usuarioService.getRanking();
  }

  @Post('ofensiva')
  registrarOfensiva() { throw new GoneException('Ofensiva registrada somente por eventos de estudo confirmados.'); }

  @Post('push-token')
  salvarPushToken() {
    throw new GoneException('Lembretes remotos desativados; configure os lembretes locais opcionais no aplicativo.');
  }
  @Patch('me')
  async atualizarPerfil(@CurrentUser() user: Usuario, @Body() dto: UpdateProfileDto) {
    return privateProfile(await this.usuarioService.updateName(user.id_usuario, dto.nome));
  }

  @Header('Cache-Control','no-store')
  @Get('me/export')
  @Throttle({default:{limit:3,ttl:60000}})
  exportAccount(@CurrentUser() user:Usuario){return this.usuarioService.exportAccount(user.id_usuario);}

  @Delete('me')
  @Throttle({default:{limit:3,ttl:60000}})
  deleteAccount(@CurrentUser() user:Usuario,@Body() dto:DeleteAccountDto){return this.usuarioService.deleteAccount(user.id_usuario,dto.senha);}

  @Get('me')
  buscarMeuPerfil(@CurrentUser() user: Usuario) {
    return privateProfile(user);
  }

  @Get(':id')
  buscarUm(
    @CurrentUser() user: Usuario,
    @Param('id', ParseIntPipe) id: number,
  ) {
    if (id !== user.id_usuario) throw new ForbiddenException();
    return privateProfile(user);
  }
}
