import { AuthAttemptLimiter } from './auth-attempt-limiter';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsuarioService } from '../usuario/usuario.service';
import { LoginDto } from './dto/login.dto';
import { CreateUsuarioDto } from '../usuario/dto/create-usuario.dto';
import { privateProfile } from '../usuario/usuario-response';

@Injectable()
export class AuthService {
  private readonly attempts=new AuthAttemptLimiter();
  constructor(
    private readonly usuarioService: UsuarioService,
    private readonly jwtService: JwtService,
  ) {}

  issuePasswordReset(email:string){return this.usuarioService.issuePasswordReset(email);}
  resetPassword(code:string,senha:string){return this.usuarioService.resetPassword(code,senha);}
  async logout(id:number){await this.usuarioService.revokeSessions(id);return {revoked:true};}
  async login(loginDto: LoginDto,ip='unknown') {
    this.attempts.consume('login',loginDto.email,ip);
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

  async register(registerDto: CreateUsuarioDto,ip='unknown') {
    this.attempts.consume('register',registerDto.email,ip);
    const novoUsuario = await this.usuarioService.create(registerDto);

    const payload = { sub: novoUsuario.id_usuario, ver: novoUsuario.session_version??0 };
    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      usuario: privateProfile(novoUsuario),
    };
  }
}
