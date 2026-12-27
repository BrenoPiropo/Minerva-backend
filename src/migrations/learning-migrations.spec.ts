import { UserLearning1760000002000 } from './1760000002000-user-learning';
import {
  VocabularyCorrections1760000003000,
  VOCABULARY_CORRECTIONS,
} from './1760000003000-vocabulary-corrections';
test('creates only the learning account table and preserves word IDs in corrections', async () => {
  const runner = { query: jest.fn().mockResolvedValue(undefined) };
  await new UserLearning1760000002000().up(runner as any);
  expect(runner.query.mock.calls[0][0]).toContain(
    'FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE',
  );
  runner.query.mockClear();
  await new VocabularyCorrections1760000003000().up(runner as any);
  expect(runner.query).toHaveBeenCalledTimes(VOCABULARY_CORRECTIONS.length);
  for (const [sql, params] of runner.query.mock.calls) {
    expect(sql).toContain('UPDATE word SET traducao=?');
    expect(sql).not.toMatch(/DELETE|DROP|INSERT/);
    expect(params).toHaveLength(4);
  }
});
