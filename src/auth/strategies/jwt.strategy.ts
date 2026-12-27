import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UsuarioService } from '../../usuario/usuario.service';
import { requireJwtSecret } from '../../config/environment';

export interface JwtPayload {
  sub: number;
  ver?:number;
  exp: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly usuarioService: UsuarioService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      algorithms: ['HS256'],
      secretOrKey: requireJwtSecret(configService.get('JWT_SECRET')),
    });
  }

  async validate(payload: JwtPayload) {
    if (!Number.isSafeInteger(payload.sub) || payload.sub < 1 || !Number.isSafeInteger(payload.exp)) {
      throw new UnauthorizedException();
    }
    try {
      const usuario = await this.usuarioService.findOne(payload.sub);
      if (!usuario || !Number.isSafeInteger(payload.ver??0) || (payload.ver??0)!==(usuario.session_version??0)) throw new UnauthorizedException();
      return usuario;
    } catch (error) {
      if (error instanceof NotFoundException) throw new UnauthorizedException();
      throw error;
    }
  }
}
