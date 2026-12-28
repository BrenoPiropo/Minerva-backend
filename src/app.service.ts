import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { journalFromEnvironment, readDeletions } from './backup/journal';

@Injectable()
export class AppService {
  constructor(private readonly database: DataSource) {}
  getHello(): string {
    return 'Hello World!';
  }

  async ready() {
    try {
      if (!this.database.isInitialized) throw new Error('Database unavailable');
      const rows: { name: string }[] = await this.database.query('SELECT name FROM migrations');
      const applied = new Set(rows.map(row => row.name));
      if (!this.database.migrations.length || this.database.migrations.some(migration => !applied.has(migration.name ?? migration.constructor.name))) throw new Error('Pending migrations');
      if (process.env.NODE_ENV === 'production') readDeletions(journalFromEnvironment(true)!);
      return { status: 'ready' };
    } catch {
      // No database details, names, credentials or deletion records in the public endpoint.
      throw new ServiceUnavailableException('Service not ready');
    }
  }
}
