import { randomBytes } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import {
  requireEnvironmentValue,
  requireJwtSecret,
  validateEnvironment,
} from './environment';

describe('Minerva environment credentials', () => {
  const validEnvironment = (): Record<string, string> => ({
    DB_USERNAME: 'test-user',
    DB_PASSWORD: randomBytes(16).toString('hex'),
    JWT_SECRET: randomBytes(32).toString('hex'),
    PORT: '3000',
  });

  it('preserves explicitly supplied credentials and other environment values', () => {
    const environment = validEnvironment();
    expect(validateEnvironment(environment)).toEqual(environment);
  });

  it.each(['DB_USERNAME', 'DB_PASSWORD', 'JWT_SECRET'])(
    'fails fast when %s is missing',
    (name) => {
      const { [name]: _omitted, ...environment } = validEnvironment();
      expect(() => validateEnvironment(environment)).toThrow(name);
    },
  );

  it.each([undefined, null, '', '   ', 123])(
    'rejects unset or non-string required values',
    (value) => {
      expect(() => requireEnvironmentValue('DB_PASSWORD', value)).toThrow(
        'DB_PASSWORD',
      );
    },
  );

  it.each([
    'short',
    'replace_me_for_real_before_deployment',
    'x'.repeat(32) + '_change_me',
  ])(
    'rejects short or placeholder JWT configuration without printing the secret',
    (value) => {
      expect(() => requireJwtSecret(value)).toThrow('JWT_SECRET');
      expect(() => requireJwtSecret(value)).not.toThrow(value);
    },
  );

  it('rejects tokens signed with the previous secret after rotation', () => {
    const before = new JwtService({
      secret: requireJwtSecret(validEnvironment().JWT_SECRET),
    });
    const after = new JwtService({
      secret: requireJwtSecret(validEnvironment().JWT_SECRET),
    });
    const token = before.sign({ sub: 1 });
    expect(() => after.verify(token)).toThrow();
    expect(after.verify(after.sign({ sub: 1 }))).toMatchObject({ sub: 1 });
  });
});
