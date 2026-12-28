import { MigrationInterface, QueryRunner } from 'typeorm';
export class Gamification1760000005000 implements MigrationInterface {
 async up(q:QueryRunner){
  await q.query('ALTER TABLE usuario ADD daily_goal_xp INT NOT NULL DEFAULT 50');
  // TiDB resolves index columns against the schema before the ALTER statement.
  // Publish the column first; the unique constraint must still be enforced.
  await q.query('ALTER TABLE desafio_diario ADD code VARCHAR(40) NULL');
  await q.query('ALTER TABLE desafio_diario ADD UNIQUE KEY UQ_desafio_code (code)');
  await q.query(`CREATE TABLE learning_event (
    id_usuario INT NOT NULL,event_key VARCHAR(160) NOT NULL,
    activity VARCHAR(40) NOT NULL,kind VARCHAR(16) NOT NULL,source_id VARCHAR(100) NOT NULL,
    attempts INT NOT NULL,correct INT NOT NULL,xp INT NOT NULL,day DATE NOT NULL,created_at DATETIME NOT NULL,
    PRIMARY KEY(id_usuario,event_key), KEY IX_learning_event_day(id_usuario,day),
    CONSTRAINT FK_learning_event_usuario FOREIGN KEY(id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
   ) ENGINE=InnoDB`);
  await q.query("INSERT INTO desafio_diario (code,titulo,descricao,xp_recompensa,objetivo_quantidade,tipo) VALUES ('daily-correct-v1','Primeiros passos','Acerte 5 exercícios hoje.',30,5,'acertos'),('daily-study-v1','Foco e dedicação','Registre 10 tentativas de estudo hoje.',40,10,'estudo'),('daily-review-v1','Mestre da memória','Acerte 3 revisões hoje.',30,3,'revisoes')");
  await q.query("UPDATE usuario SET nivel=CAST(FLOOR(xp_total/100)+1 AS CHAR)");
 }
 async down(q:QueryRunner){
  await q.query('DROP TABLE learning_event');
  await q.query("DELETE FROM usuario_desafio WHERE id_desafio IN (SELECT id_desafio FROM desafio_diario WHERE code IN ('daily-correct-v1','daily-study-v1','daily-review-v1'))");
  await q.query("DELETE FROM desafio_diario WHERE code IN ('daily-correct-v1','daily-study-v1','daily-review-v1')");
  await q.query('ALTER TABLE desafio_diario DROP INDEX UQ_desafio_code');
  await q.query('ALTER TABLE desafio_diario DROP COLUMN code');
  await q.query('ALTER TABLE usuario DROP COLUMN daily_goal_xp');
 }
}
