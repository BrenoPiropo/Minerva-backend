import { QueryRunner } from 'typeorm';
import { Gamification1760000005000 } from './1760000005000-gamification';
import { PasswordReset1760000007000 } from './1760000007000-password-reset';
import { AccountIdentity1760000008000 } from './1760000008000-account-identity';

describe('MySQL/TiDB schema changes', () => {
  it.each([
    [new Gamification1760000005000(), 'desafio_diario', 'code', 'UQ_desafio_code'],
    [new PasswordReset1760000007000(), 'usuario', 'password_reset_hash', 'UQ_usuario_reset_hash'],
    [new AccountIdentity1760000008000(), 'usuario', 'backup_identity', 'UQ_usuario_backup_identity'],
  ] as const)('creates columns before dependent unique indexes (%p)', async (migration, table, column, index) => {
    const query = jest.fn().mockResolvedValue(undefined);
    const runner = { query } as unknown as QueryRunner;
    await migration.up(runner);
    const statements = query.mock.calls.map(([sql]) => String(sql));
    const addColumn = statements.findIndex(sql => sql.startsWith(`ALTER TABLE ${table} ADD `) && sql.includes(`${column} `));
    const addIndex = statements.findIndex(sql => sql.startsWith(`ALTER TABLE ${table} ADD `) && sql.includes(index));
    expect(addColumn).toBeGreaterThanOrEqual(0);
    expect(addIndex).toBeGreaterThan(addColumn);
    expect(statements[addIndex]).toMatch(/UNIQUE/);
    expect(statements[addIndex]).toContain(`(${column})`);
    expect(statements[addColumn]).not.toContain(index);
    query.mockClear();
    await migration.down(runner);
    const undo = query.mock.calls.map(([sql]) => String(sql));
    const dropIndex = undo.findIndex(sql => sql.includes(`DROP INDEX ${index}`));
    const dropColumn = undo.findIndex(sql => sql.includes(`DROP COLUMN ${column}`));
    expect(dropIndex).toBeGreaterThanOrEqual(0);
    expect(dropColumn).toBeGreaterThan(dropIndex);
  });
});
