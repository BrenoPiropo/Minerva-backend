type Environment = Record<string, unknown>;

export function requireEnvironmentValue(name: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export function requireJwtSecret(value: unknown): string {
  const secret = requireEnvironmentValue('JWT_SECRET', value);
  if (
    secret.trim().length < 32 ||
    /change[_ -]?me|sua[_ -]?chave|placeholder|replace[_ -]?me/i.test(secret)
  ) {
    throw new Error(
      'JWT_SECRET must be a non-placeholder secret of at least 32 characters',
    );
  }
  return secret;
}

// Validate before connecting to MySQL or registering authentication providers.
export function validateEnvironment(environment: Environment): Environment {
  return {
    ...environment,
    DB_USERNAME: requireEnvironmentValue(
      'DB_USERNAME',
      environment.DB_USERNAME,
    ),
    DB_PASSWORD: requireEnvironmentValue(
      'DB_PASSWORD',
      environment.DB_PASSWORD,
    ),
    JWT_SECRET: requireJwtSecret(environment.JWT_SECRET),
  };
}

/** Explicit duration in seconds; avoid ambiguous JWT string units and unlimited sessions. */
export function jwtLifetimeSeconds(value:unknown):number{
  const raw=value===undefined||value===''?'7d':String(value).trim();
  const match=/^(\d+)([smhd])?$/.exec(raw);
  if(!match)throw new Error('Invalid JWT_EXPIRES_IN (use seconds or s/m/h/d)');
  const units:Record<string,number>={s:1,m:60,h:3600,d:86400};
  const seconds=Number(match[1])*units[match[2]||'s'];
  if(!Number.isSafeInteger(seconds)||seconds<60||seconds>7*86400)throw new Error('JWT_EXPIRES_IN must be between 60 seconds and 7 days');
  return seconds;
}