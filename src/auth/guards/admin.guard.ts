import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Usuario } from '../../entities/usuario.entity';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const user = context.switchToHttp().getRequest<{ user?: Usuario }>().user;
    const ids = (this.config.get<string>('ADMIN_USER_IDS') || '')
      .split(',')
      .map((id) => id.trim());
    // Only a verified JWT subject may match an explicitly configured admin ID.
    // Missing or malformed allowlists fail closed.
    if (
      !user ||
      !ids.every(
        (id) => /^[1-9]\d*$/.test(id) && Number.isSafeInteger(Number(id)),
      ) ||
      !ids.some((id) => Number(id) === user.id_usuario)
    ) {
      throw new ForbiddenException('Administrative access required.');
    }
    return true;
  }
}
