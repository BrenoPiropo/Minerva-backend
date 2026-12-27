import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { Usuario } from './usuario.entity';
import { DesafioDiario } from './desafio.entity';

@Entity('usuario_desafio')
@Unique('UQ_usuario_desafio_data', ['usuario', 'desafio', 'data_desafio'])
export class UsuarioDesafio {
  @PrimaryGeneratedColumn({ name: 'id_usuario_desafio' })
  id_usuario_desafio: number;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'id_usuario', foreignKeyConstraintName: 'FK_ud_usuario' })
  usuario: Usuario;

  @ManyToOne(() => DesafioDiario, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'id_desafio', foreignKeyConstraintName: 'FK_ud_desafio' })
  desafio: DesafioDiario;

  @Column({ name: 'progresso_atual', default: 0 })
  progresso_atual: number;

  @Column({ default: false })
  concluido: boolean;

  @Column({ default: false })
  resgatado: boolean;

  @Column({ type: 'date' })
  data_desafio: string;
}
