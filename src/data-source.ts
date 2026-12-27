import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { databaseOptions } from './config/database';

// CLI uses the same environment configuration as NestJS.
export default new DataSource({
  ...databaseOptions((key) => process.env[key]),
  synchronize: false,
});
