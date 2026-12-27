import { MigrationInterface, QueryRunner } from 'typeorm';
// Only matching legacy rows are changed; IDs and related practice records remain intact.
export const VOCABULARY_CORRECTIONS = [
  {
    name: 'network',
    before: 'Rede de Conexão',
    after: 'Rede / Rede de computadores',
    example: 'The server is connected to a high-speed network.',
  },
  {
    name: 'deadline',
    before: 'Prazo Final',
    after: 'Prazo / Prazo final',
    example: 'We must submit the project before the deadline.',
  },
  {
    name: 'yield',
    before: 'Rendimento / Produzir',
    after: 'Produzir / Gerar / Render',
    example: 'The investment will yield high returns next year.',
  },
];
export class VocabularyCorrections1760000003000 implements MigrationInterface {
  name = 'VocabularyCorrections1760000003000';
  async up(q: QueryRunner): Promise<void> {
    for (const item of VOCABULARY_CORRECTIONS)
      await q.query(
        'UPDATE word SET traducao=? WHERE LOWER(TRIM(nome))=? AND traducao=? AND exemplo=?',
        [item.after, item.name, item.before, item.example],
      );
  }
  async down(): Promise<void> {
    throw new Error(
      'Review and back up vocabulary before reversing corrections',
    );
  }
}
