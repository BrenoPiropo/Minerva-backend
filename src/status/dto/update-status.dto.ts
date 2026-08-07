import { IsIn, IsInt, IsNotEmpty } from 'class-validator';

export class UpdateStatusDto {
  @IsInt()
  @IsNotEmpty()
  id_usuario: number;

  @IsInt()
  @IsNotEmpty()
  id_word: number;

  @IsIn(['acerto', 'erro'], { message: 'O tipo deve ser "acerto" ou "erro".' })
  @IsNotEmpty()
  tipo: 'acerto' | 'erro';
}