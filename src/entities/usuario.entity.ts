import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Exclude } from 'class-transformer';
import { UsuarioWordStatus } from './status.entity';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn({ name: 'id_usuario' })
  id_usuario: number;

  @Column()
  nome: string;

  @Column({ default: '1' })
  nivel: string;

  @Column({ name: 'data_criacao', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  data_criacao: Date;

  @Column({ unique: true })
  email: string;

  @Column()
  @Exclude({ toPlainOnly: true })
  senha: string;

  @Column({ name: 'xp_total', default: 0 })
  xp_total: number;

  @Column({ name: 'ofensiva_atual', default: 0 })
  ofensiva_atual: number;

  @Column({ name: 'maior_ofensiva', default: 0 })
  maior_ofensiva: number;

  @Column({ name: 'ultima_atividade', type: 'date', nullable: true })
  ultima_atividade: Date | null;

  @Column({ name: 'push_token', type: 'varchar', length: 255, nullable: true })
  push_token: string | null;

  @OneToMany(() => UsuarioWordStatus, (status) => status.usuario)
  status: UsuarioWordStatus[];
}