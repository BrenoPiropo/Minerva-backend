import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1760000000000 implements MigrationInterface {
  name = 'InitialSchema1760000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    // Do not silently adopt or overwrite legacy schemas created by synchronize.
    for (const table of [
      'usuario',
      'word',
      'desafio_diario',
      'usuario_word_status',
      'usuario_desafio',
    ]) {
      if (await queryRunner.hasTable(table)) {
        throw new Error(
          'Legacy Minerva schema detected; compare schema and back up before adopting the migration',
        );
      }
    }
    await queryRunner.query(`CREATE TABLE usuario (
      id_usuario INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(255) NOT NULL, nivel VARCHAR(255) NOT NULL DEFAULT '1',
      data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      email VARCHAR(255) NOT NULL, senha VARCHAR(255) NOT NULL,
      xp_total INT NOT NULL DEFAULT 0, ofensiva_atual INT NOT NULL DEFAULT 0,
      maior_ofensiva INT NOT NULL DEFAULT 0, ultima_atividade DATE NULL, push_token VARCHAR(255) NULL,
      CONSTRAINT UQ_usuario_email UNIQUE (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await queryRunner.query(`CREATE TABLE word (
      idWord INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      nome VARCHAR(255) NOT NULL, traducao VARCHAR(255) NOT NULL,
      dificuldade VARCHAR(255) NOT NULL, categoria VARCHAR(255) NOT NULL DEFAULT 'Geral', exemplo TEXT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await queryRunner.query(`CREATE TABLE desafio_diario (
      id_desafio INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      titulo VARCHAR(255) NOT NULL, descricao VARCHAR(255) NOT NULL,
      xp_recompensa INT NOT NULL DEFAULT 20, objetivo_quantidade INT NOT NULL DEFAULT 1,
      tipo VARCHAR(50) NOT NULL DEFAULT 'acertos'
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await queryRunner.query(`CREATE TABLE usuario_word_status (
      id_status INT NOT NULL AUTO_INCREMENT PRIMARY KEY, acertos INT NOT NULL DEFAULT 0,
      erros INT NOT NULL DEFAULT 0, status_revisao TINYINT NOT NULL DEFAULT 0,
      fk_usuario INT NOT NULL, fk_word INT NOT NULL,
      CONSTRAINT UQ_status_usuario_word UNIQUE (fk_usuario, fk_word),
      CONSTRAINT FK_status_usuario FOREIGN KEY (fk_usuario) REFERENCES usuario(id_usuario),
      CONSTRAINT FK_status_word FOREIGN KEY (fk_word) REFERENCES word(idWord)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    await queryRunner.query(`CREATE TABLE usuario_desafio (
      id_usuario_desafio INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
      id_usuario INT NOT NULL, id_desafio INT NOT NULL,
      progresso_atual INT NOT NULL DEFAULT 0, concluido TINYINT NOT NULL DEFAULT 0,
      resgatado TINYINT NOT NULL DEFAULT 0, data_desafio DATE NOT NULL,
      CONSTRAINT UQ_usuario_desafio_data UNIQUE (id_usuario, id_desafio, data_desafio),
      CONSTRAINT FK_ud_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
      CONSTRAINT FK_ud_desafio FOREIGN KEY (id_desafio) REFERENCES desafio_diario(id_desafio) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  }

  async down(): Promise<void> {
    // The baseline contains user data. Reversal must use an explicitly reviewed backup procedure.
    throw new Error(
      'Initial schema rollback disabled; use an approved database restore',
    );
  }
}
