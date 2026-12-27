import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Usuario } from './usuario.entity';
import { OnboardingState } from '../onboarding/onboarding.model';

@Entity('usuario_onboarding')
export class UsuarioOnboarding {
  @PrimaryColumn({ type: 'int' })
  id_usuario: number;

  @OneToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'id_usuario',
    referencedColumnName: 'id_usuario',
    foreignKeyConstraintName: 'FK_onboarding_usuario',
  })
  usuario: Usuario;

  @Column({ type: 'json' })
  state: OnboardingState;

  @UpdateDateColumn({ type: 'timestamp', name: 'updated_at' })
  updatedAt: Date;
}
