import { MigrationInterface, QueryRunner } from 'typeorm';
export class UserLearning1760000002000 implements MigrationInterface {
  name = 'UserLearning1760000002000';
  async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE usuario_learning (
    id_usuario INT NOT NULL PRIMARY KEY,
    state JSON NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT FK_learning_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  }
  async down(): Promise<void> {
    throw new Error(
      'Learning rollback disabled; preserve account progress before reviewed rollback',
    );
  }
}
