import { MigrationInterface, QueryRunner } from 'typeorm';

export class AccountIdentity1760000008000 implements MigrationInterface {
  async up(runner:QueryRunner){
    await runner.query('ALTER TABLE usuario ADD COLUMN backup_identity CHAR(36) NULL');
    await runner.query('UPDATE usuario SET backup_identity=UUID() WHERE backup_identity IS NULL');
    await runner.query('ALTER TABLE usuario MODIFY backup_identity CHAR(36) NOT NULL');
    await runner.query('ALTER TABLE usuario ADD CONSTRAINT UQ_usuario_backup_identity UNIQUE (backup_identity)');
  }
  async down(runner:QueryRunner){
    await runner.query('ALTER TABLE usuario DROP INDEX UQ_usuario_backup_identity');
    await runner.query('ALTER TABLE usuario DROP COLUMN backup_identity');
  }
}
