import { IsIn, IsInt, IsNotEmpty, IsOptional, Min } from 'class-validator';

export class UpdateStatusDto {
  // Compatibility with the old client; ownership is always derived from JWT.
  @IsOptional()
  @IsInt()
  @Min(1)
  id_usuario?: number;

  @IsInt()
  @Min(1)
  @IsNotEmpty()
  id_word: number;

  @IsIn(['acerto', 'erro'], { message: 'O tipo deve ser "acerto" ou "erro".' })
  @IsNotEmpty()
  tipo: 'acerto' | 'erro';
}
