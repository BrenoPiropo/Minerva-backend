import {AccountIdentity1760000008000} from '../migrations/1760000008000-account-identity';
import {PasswordReset1760000007000} from '../migrations/1760000007000-password-reset';
import { AccountSessions1760000006000 } from '../migrations/1760000006000-account-sessions';
import { LearningEvent } from '../entities/learning-event.entity';
import { Gamification1760000005000 } from '../migrations/1760000005000-gamification';
import { PracticeRound } from '../entities/practice-round.entity';
import { PracticeRounds1760000004000 } from '../migrations/1760000004000-practice-rounds';
import { VocabularyCorrections1760000003000 } from '../migrations/1760000003000-vocabulary-corrections';
import { UsuarioLearning } from '../entities/usuario-learning.entity';
import { UserLearning1760000002000 } from '../migrations/1760000002000-user-learning';
import { UsuarioOnboarding } from '../entities/usuario-onboarding.entity';
import { UserOnboarding1760000001000 } from '../migrations/1760000001000-user-onboarding';
import { readFileSync } from 'node:fs';
import { DataSourceOptions } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';
import { Word } from '../entities/word.entity';
import { UsuarioWordStatus } from '../entities/status.entity';
import { DesafioDiario } from '../entities/desafio.entity';
import { UsuarioDesafio } from '../entities/usuario-desafio.entity';
import { InitialSchema1760000000000 } from '../migrations/1760000000000-initial-schema';
import { requireEnvironmentValue } from './environment';

export function databaseOptions(
  get: (key: string) => unknown,
): DataSourceOptions {
  const production = get('NODE_ENV') === 'production';
  const host = String(get('DB_HOST') ?? 'localhost').trim();
  const port = Number(get('DB_PORT') ?? 3306);
  if (
    !host ||
    /[\s/@]/.test(host) ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(
      'Invalid DB_HOST or DB_PORT; configure hostname and port separately',
    );
  }
  const synchronize = get('DB_SYNCHRONIZE') === 'true';
  if (production && synchronize)
    throw new Error('DB_SYNCHRONIZE is forbidden in production');
  const sslValue = get('DB_SSL');
  if (sslValue !== undefined && sslValue !== 'true' && sslValue !== 'false')
    throw new Error('DB_SSL must be true or false');
  const ssl = sslValue === undefined ? production : sslValue === 'true';
  const local = ['localhost', '127.0.0.1', '::1', 'db'].includes(host);
  if (production && !ssl)
    throw new Error('Production remote database requires TLS');
  const caFile = get('DB_SSL_CA_FILE');
  const ca = typeof caFile === 'string' && caFile ? readFileSync(caFile, 'utf8') : get('DB_SSL_CA');
  return {
    type: 'mysql',
    host,
    port,
    username: requireEnvironmentValue('DB_USERNAME', get('DB_USERNAME')),
    password: requireEnvironmentValue('DB_PASSWORD', get('DB_PASSWORD')),
    database: String(get('DB_DATABASE') ?? 'minerva_db'),
    entities: [
      Usuario,
      Word,
      UsuarioWordStatus,
      DesafioDiario,
      UsuarioDesafio,
      UsuarioOnboarding,
      UsuarioLearning,
      PracticeRound,
      LearningEvent,
    ],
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
    migrationsRun: false,
    migrationsTransactionMode: 'none',
    synchronize,
    ssl: ssl
      ? {
          rejectUnauthorized: true,
          verifyIdentity: production || !local,
          ...(typeof ca === 'string' && ca
            ? { ca: ca.replace(/\\n/g, '\n') }
            : {}),
        }
      : false,
  };
}
