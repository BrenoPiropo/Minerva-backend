import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsuarioService } from '../usuario/usuario.service';
import { LoginDto } from './dto/login.dto';
import { CreateUsuarioDto } from '../usuario/dto/create-usuario.dto';
import { privateProfile } from '../usuario/usuario-response';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
  ) {}

  async logout(id:number){await this.usuarioService.revokeSessions(id);return {revoked:true};}
  async login(loginDto: LoginDto) {
    const usuario = await this.usuarioService.validateUser(
      loginDto.email,
      loginDto.senha,
    );

    const payload = { sub: usuario.id_usuario, ver: usuario.session_version??0 };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      usuario: privateProfile(usuario),
    };
  }

  async register(registerDto: CreateUsuarioDto) {
    const novoUsuario = await this.usuarioService.create(registerDto);

    const payload = { sub: novoUsuario.id_usuario, ver: novoUsuario.session_version??0 };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      usuario: privateProfile(novoUsuario),
    };
  }
}
