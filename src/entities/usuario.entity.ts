import { Entity, PrimaryGeneratedColumn, Column, OneToMany, Unique } from 'typeorm';
import { Exclude } from 'class-transformer';
import { UsuarioWordStatus } from './status.entity';

@Entity('usuario')
@Unique('UQ_usuario_email', ['email'])
@Unique('UQ_usuario_reset_hash',['password_reset_hash'])
@Unique('UQ_usuario_backup_identity',['backup_identity'])
export class Usuario {
  @PrimaryGeneratedColumn({ name: 'id_usuario' })
  id_usuario: number;

  @Column({type:'char',length:36,name:'backup_identity',update:false})
  @Exclude({toPlainOnly:true}) backup_identity:string;

  @Column()
  nome: string;

  @Column({ default: '1' })
  nivel: string;

  @Column({ name: 'data_criacao', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  data_criacao: Date;

  @Column()
  email: string;

  @Column()
  @Exclude({ toPlainOnly: true })
  senha: string;

  @Column({name:'daily_goal_xp',default:50}) daily_goal_xp:number;
  @Column({name:'session_version',default:0}) @Exclude({toPlainOnly:true}) session_version:number;

  @Column({type:'char',length:64,nullable:true,name:'password_reset_hash'})
  @Exclude({toPlainOnly:true}) password_reset_hash:string|null;
  @Column({type:'datetime',nullable:true,name:'password_reset_expires_at'})
  @Exclude({toPlainOnly:true}) password_reset_expires_at:Date|null;

  @Column({ name: 'xp_total', default: 0 })
  xp_total: number;

  @Column({ name: 'ofensiva_atual', default: 0 })
  ofensiva_atual: number;

  @Column({ name: 'maior_ofensiva', default: 0 })
  maior_ofensiva: number;

  @Column({ name: 'ultima_atividade', type: 'date', nullable: true })
  ultima_atividade: Date | null;

  @Column({ name: 'push_token', type: 'varchar', length: 255, nullable: true })
  @Exclude({ toPlainOnly: true })
  push_token: string | null;

  @OneToMany(() => UsuarioWordStatus, (status) => status.usuario)
  status: UsuarioWordStatus[];
}
