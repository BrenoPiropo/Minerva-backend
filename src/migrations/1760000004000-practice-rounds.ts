import { MigrationInterface, QueryRunner } from 'typeorm';
export class PracticeRounds1760000004000 implements MigrationInterface {
  async up(q: QueryRunner) {
    await q.query('ALTER TABLE usuario_word_status ADD next_review_at DATETIME NULL, ADD review_stage INT NOT NULL DEFAULT 0');
    await q.query('CREATE TABLE practice_round (id VARCHAR(36) NOT NULL PRIMARY KEY, id_usuario INT NOT NULL, state JSON NOT NULL, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, CONSTRAINT FK_practice_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE) ENGINE=InnoDB');
  }
  async down(q: QueryRunner) {
    await q.query('DROP TABLE practice_round');
    await q.query('ALTER TABLE usuario_word_status DROP COLUMN next_review_at, DROP COLUMN review_stage');
  }
}
