import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { UsuarioWordStatus } from './status.entity';

@Entity('word')
export class Word {
  @PrimaryGeneratedColumn()
  idWord: number;

  @Column()
  nome: string;

  @Column()
  traducao: string;

  @Column()
  dificuldade: string;

  @Column()
  exemplo: string;

  @OneToMany(() => UsuarioWordStatus, (status) => status.word)
  status: UsuarioWordStatus[];
}