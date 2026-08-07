import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsuarioService } from '../usuario/usuario.service';
import { LoginDto } from './dto/login.dto';
import { CreateUsuarioDto } from '../usuario/dto/create-usuario.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const usuario = await this.usuarioService.validateUser(
      loginDto.email,
      loginDto.senha,
    );

    const payload = { sub: usuario.id_usuario, email: usuario.email };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      usuario,
    };
  }

  async register(registerDto: CreateUsuarioDto) {
    const novoUsuario = await this.usuarioService.create(registerDto);

    const payload = { sub: novoUsuario.id_usuario, email: novoUsuario.email };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      usuario: novoUsuario,
    };
  }
}
