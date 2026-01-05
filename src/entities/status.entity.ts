import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Usuario } from './usuario.entity';
import { Word } from './word.entity';

@Entity('usuario_word_status')
export class UsuarioWordStatus {
  @PrimaryGeneratedColumn()
  id_status: number;

  @Column({ default: 0 })
  acertos: number;

  @Column({ default: 0 })
  erros: number;

  @Column({ type: 'tinyint', default: 0 })
  status_revisao: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.status)
  @JoinColumn({ name: 'fk_usuario' })
  usuario: Usuario;

  @ManyToOne(() => Word, (word) => word.status)
  @JoinColumn({ name: 'fk_word' })
  word: Word;
}
