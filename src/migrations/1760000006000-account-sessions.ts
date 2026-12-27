import { MigrationInterface, QueryRunner } from 'typeorm';
export class AccountSessions1760000006000 implements MigrationInterface {
  async up(q:QueryRunner){await q.query('ALTER TABLE usuario ADD session_version INT NOT NULL DEFAULT 0');}
  async down(q:QueryRunner){await q.query('ALTER TABLE usuario DROP COLUMN session_version');}
}
