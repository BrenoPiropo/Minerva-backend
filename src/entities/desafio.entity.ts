import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Unique } from 'typeorm';
import { UsuarioDesafio } from './usuario-desafio.entity';

@Entity('desafio_diario')
@Unique('UQ_desafio_code',['code'])
export class DesafioDiario {
  @PrimaryGeneratedColumn({ name: 'id_desafio' })
  id_desafio: number;

  @Column()
  titulo: string;

  @Column({type:'varchar',length:40,nullable:true}) code:string|null;

  @Column()
  descricao: string;

  @Column({ name: 'xp_recompensa', default: 20 })
  xp_recompensa: number;

  @Column({ name: 'objetivo_quantidade', default: 1 })
  objetivo_quantidade: number;

  @Column({ type: 'varchar', length: 50, default: 'acertos' })
  tipo: 'acertos' | 'revisoes' | 'xp' | 'estudo';

  @OneToMany(() => UsuarioDesafio, (ud) => ud.desafio)
  usuariosDesafios: UsuarioDesafio[];
}
