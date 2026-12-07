import { existsSync } from 'node:fs';
import { join } from 'node:path';

const envFile = join(import.meta.dirname, '../.env');

/** 读取 ch04-nestjs/.env 里的 DATABASE_URL；没有配置时使用本地默认数据库。 */
export function databaseUrl(): string {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  return (
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@127.0.0.1:5432/stage4'
  );
}
