import {MigrationInterface,QueryRunner} from 'typeorm';
export class PasswordReset1760000007000 implements MigrationInterface{
 async up(q:QueryRunner){
  await q.query('ALTER TABLE usuario ADD COLUMN password_reset_hash CHAR(64) NULL, ADD COLUMN password_reset_expires_at DATETIME NULL');
  await q.query('ALTER TABLE usuario ADD UNIQUE INDEX UQ_usuario_reset_hash (password_reset_hash)');
 }
 async down(q:QueryRunner){
  await q.query('ALTER TABLE usuario DROP INDEX UQ_usuario_reset_hash');
  await q.query('ALTER TABLE usuario DROP COLUMN password_reset_hash, DROP COLUMN password_reset_expires_at');
 }
}
