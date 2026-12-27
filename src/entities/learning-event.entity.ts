import { Column, Entity, Index, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Usuario } from './usuario.entity';
@Entity('learning_event')
@Index('IX_learning_event_day',['id_usuario','day'])
export class LearningEvent {
 @PrimaryColumn({type:'int'}) id_usuario:number;
 @ManyToOne(()=>Usuario,{nullable:false,onDelete:'CASCADE'})
 @JoinColumn({name:'id_usuario',foreignKeyConstraintName:'FK_learning_event_usuario'}) usuario:Usuario;
 @PrimaryColumn({type:'varchar',length:160}) event_key:string;
 @Column({type:'varchar',length:40}) activity:string;
 @Column({type:'varchar',length:16}) kind:'answer'|'completion'|'reward';
 @Column({type:'varchar',length:100}) source_id:string;
 @Column({type:'int'}) attempts:number;
 @Column({type:'int'}) correct:number;
 @Column({type:'int'}) xp:number;
 @Column({type:'date'}) day:string;
 @Column({type:'datetime'}) created_at:Date;
}
