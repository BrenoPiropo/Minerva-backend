import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UsuarioDesafio } from './usuario-desafio.entity';

@Entity('desafio_diario')
export class DesafioDiario {
  @PrimaryGeneratedColumn({ name: 'id_desafio' })
  id_desafio: number;

  @Column()
  titulo: string;

  @Column()
  descricao: string;

  @Column({ name: 'xp_recompensa', default: 20 })
  xp_recompensa: number;

  @Column({ name: 'objetivo_quantidade', default: 1 })
  objetivo_quantidade: number;

  @Column({ type: 'varchar', length: 50, default: 'acertos' })
  tipo: 'acertos' | 'revisoes' | 'xp';

  @OneToMany(() => UsuarioDesafio, (ud) => ud.desafio)
  usuariosDesafios: UsuarioDesafio[];
}
