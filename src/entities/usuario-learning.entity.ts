import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Usuario } from './usuario.entity';
import type { LearningState } from '../learning/learning.model';
@Entity('usuario_learning')
export class UsuarioLearning {
  @PrimaryColumn({ type: 'int' }) id_usuario: number;
  @OneToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id_usuario',
    foreignKeyConstraintName: 'FK_learning_usuario',
  })
  usuario: Usuario;
  @Column({ type: 'json' }) state: LearningState;
  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' }) updatedAt: Date;
}
