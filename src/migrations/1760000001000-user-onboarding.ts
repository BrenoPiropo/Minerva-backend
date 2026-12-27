import { MigrationInterface, QueryRunner } from 'typeorm';

export class UserOnboarding1760000001000 implements MigrationInterface {
  name = 'UserOnboarding1760000001000';
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE usuario_onboarding (
      id_usuario INT NOT NULL PRIMARY KEY,
      state JSON NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT FK_onboarding_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  }
  async down(): Promise<void> {
    throw new Error(
      'Onboarding rollback disabled; back up user preferences and consent before reviewed rollback',
    );
  }
}
