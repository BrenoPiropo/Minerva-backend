import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { Usuario } from './usuario.entity';
import { Round } from '../practice/round';
@Entity('practice_round')
export class PracticeRound {
  @PrimaryColumn({ type: 'varchar', length: 36 }) id: string;
  @Column({ type: 'int' }) id_usuario: number;
  @ManyToOne(() => Usuario, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'id_usuario', foreignKeyConstraintName: 'FK_practice_usuario' })
  usuario: Usuario;
  @Column({ type: 'json' }) state: Round;
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime' }) updatedAt: Date;
}
