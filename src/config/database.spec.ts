import {AccountIdentity1760000008000} from '../migrations/1760000008000-account-identity';
import {PasswordReset1760000007000} from '../migrations/1760000007000-password-reset';
import { AccountSessions1760000006000 } from '../migrations/1760000006000-account-sessions';
import { Gamification1760000005000 } from '../migrations/1760000005000-gamification';
import { PracticeRounds1760000004000 } from '../migrations/1760000004000-practice-rounds';
import { VocabularyCorrections1760000003000 } from '../migrations/1760000003000-vocabulary-corrections';
import { UserLearning1760000002000 } from '../migrations/1760000002000-user-learning';
import { UserOnboarding1760000001000 } from '../migrations/1760000001000-user-onboarding';
import { databaseOptions } from './database';
import { InitialSchema1760000000000 } from '../migrations/1760000000000-initial-schema';
import { DataSource } from 'typeorm';
import { UsuarioWordStatus } from '../entities/status.entity';
import { UsuarioDesafio } from '../entities/usuario-desafio.entity';

describe('Database configuration and baseline', () => {
  const options = (values: Record<string, string> = {}) => {
    const environment = {
      DB_USERNAME: 'test-user',
      DB_PASSWORD: 'test-only',
      ...values,
    };
    return databaseOptions((key) => environment[key]);
  };

  it('uses migrations without automatic schema synchronization by default', () => {
    expect(options()).toMatchObject({
      synchronize: false,
      migrationsRun: false,
      migrations: [
        InitialSchema1760000000000,
        UserOnboarding1760000001000,
        UserLearning1760000002000,
        VocabularyCorrections1760000003000,
        PracticeRounds1760000004000,
        Gamification1760000005000,
        AccountSessions1760000006000,
        PasswordReset1760000007000,
        AccountIdentity1760000008000,
      ],
    });
  });

  it('never allows enabling synchronize in production', () => {
    expect(() =>
      options({ NODE_ENV: 'production', DB_SYNCHRONIZE: 'true' }),
    ).toThrow('DB_SYNCHRONIZE');
  });

  it('verifies remote database TLS certificates', () => {
    expect(
      options({ NODE_ENV: 'production', DB_HOST: 'db.example.test' }),
    ).toMatchObject({ ssl: { rejectUnauthorized: true } });
    expect(() =>
      options({
        NODE_ENV: 'production',
        DB_HOST: 'db.example.test',
        DB_SSL: 'false',
      }),
    ).toThrow('TLS');
  });

  it('rejects unencrypted production database even on internal compose network', () => {
    expect(
      ()=>options({ NODE_ENV: 'production', DB_HOST: 'db', DB_SSL: 'false' }),
    ).toThrow('TLS');
  });

  it.each([
    { DB_PORT: '70000' },
    { DB_HOST: 'mysql://user:password@example.test' },
    { DB_SSL: 'maybe' },
  ])('rejects malformed database configuration (%j)', (environment) => {
    expect(() => options(environment)).toThrow();
  });

  it('creates all five tables and integrity constraints on an empty database', async () => {
    const runner = {
      hasTable: jest.fn().mockResolvedValue(false),
      query: jest.fn().mockResolvedValue(undefined),
    };
    await new InitialSchema1760000000000().up(runner as any);
    expect(runner.query).toHaveBeenCalledTimes(5);
    const sql = runner.query.mock.calls.flat().join('\n');
    expect(sql).toContain(
      'UQ_status_usuario_word UNIQUE (fk_usuario, fk_word)',
    );
    expect(sql).toContain(
      'UQ_usuario_desafio_data UNIQUE (id_usuario, id_desafio, data_desafio)',
    );
    expect(sql).toContain('UQ_usuario_email UNIQUE (email)');
  });

  it('adds only the onboarding table with an account-scoped primary key and cascading foreign key', async () => {
    const runner = { query: jest.fn().mockResolvedValue(undefined) };
    await new UserOnboarding1760000001000().up(runner as any);
    expect(runner.query).toHaveBeenCalledTimes(1);
    const sql = runner.query.mock.calls[0][0];
    expect(sql).toContain('CREATE TABLE usuario_onboarding');
    expect(sql).toContain('id_usuario INT NOT NULL PRIMARY KEY');
    expect(sql).toContain('REFERENCES usuario(id_usuario) ON DELETE CASCADE');
    expect(sql).not.toContain('DROP TABLE');
  });

  it('refuses to modify a legacy database', async () => {
    const runner = {
      hasTable: jest.fn().mockResolvedValue(true),
      query: jest.fn(),
    };
    await expect(
      new InitialSchema1760000000000().up(runner as any),
    ).rejects.toThrow('Legacy Minerva schema');
    expect(runner.query).not.toHaveBeenCalled();
  });

  it('builds entity metadata with the same unique keys as the migration, without opening a connection', async () => {
    const source = new DataSource(options());
    await (source as any).buildMetadatas();
    for (const [entity, name] of [
      [UsuarioWordStatus, 'UQ_status_usuario_word'],
      [UsuarioDesafio, 'UQ_usuario_desafio_data'],
    ] as const) {
      const metadata = source.getMetadata(entity);
      const uniqueNames = [
        ...metadata.uniques.map((key) => key.name),
        ...metadata.indices
          .filter((key) => key.isUnique)
          .map((key) => key.name),
      ];
      expect(uniqueNames).toContain(name);
    }
  });
});
