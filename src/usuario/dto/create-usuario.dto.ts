import { Transform } from 'class-transformer';
import {
  IsByteLength,
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUsuarioDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'O nome é obrigatório.' })
  @MaxLength(255, { message: 'O nome deve ter até 255 caracteres.' })
  nome: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsEmail({}, { message: 'Forneça um e-mail válido.' })
  @MaxLength(254)
  @IsNotEmpty({ message: 'O e-mail é obrigatório.' })
  email: string;

  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres.' })
  @IsByteLength(1, 72, { message: 'A senha ultrapassa o limite de 72 bytes.' })
  @Matches(/\S/, { message: 'A senha não pode conter apenas espaços.' })
  @IsNotEmpty({ message: 'A senha é obrigatória.' })
  senha: string;
}
