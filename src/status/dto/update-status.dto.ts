export class UpdateStatusDto {
  id_usuario: number;
  id_word: number;
  tipo: 'acerto' | 'erro'; // Para sabermos qual contador incrementar
}