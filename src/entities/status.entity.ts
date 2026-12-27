import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { Usuario } from './usuario.entity';
import { Word } from './word.entity';

@Entity('usuario_word_status')
@Unique('UQ_status_usuario_word', ['usuario', 'word'])
export class UsuarioWordStatus {
  @PrimaryGeneratedColumn()
  id_status: number;

  @Column({ default: 0 })
  acertos: number;

  @Column({ default: 0 })
  erros: number;

  @Column({ type: 'tinyint', default: 0 })
  status_revisao: number;

  @Column({name:'next_review_at', type:'datetime', nullable:true}) nextReviewAt: Date | null;
  @Column({name:'review_stage', default:0}) reviewStage: number;

  @ManyToOne(() => Usuario, (usuario) => usuario.status, { nullable: false })
  @JoinColumn({ name: 'fk_usuario', foreignKeyConstraintName: 'FK_status_usuario' })
  usuario: Usuario;

  @ManyToOne(() => Word, (word) => word.status, { nullable: false })
  @JoinColumn({ name: 'fk_word', foreignKeyConstraintName: 'FK_status_word' })
  word: Word;
}
