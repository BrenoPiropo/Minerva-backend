import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UsuarioWordStatus } from './status.entity';


@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn({ name: 'id_usuario' }) // <-- Força o nome exato do banco
  id_usuario: number;

  @Column()
  nome: string;

  @Column()
  nivel: string; // Verifique se no banco é VARCHAR

  @Column({ name: 'data_criacao', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  data_criacao: Date;
  
  @Column({ unique: true })
  email: string;

  @Column()
  senha: string;

  @Column({ name: 'xp_total', default: 0 }) // <-- Força o nome com underline
  xp_total: number;
  
  @OneToMany(() => UsuarioWordStatus, (status) => status.usuario)
  status: UsuarioWordStatus[];
}