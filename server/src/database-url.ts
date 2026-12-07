import { existsSync } from 'node:fs';
import { join } from 'node:path';

const envFile = join(import.meta.dirname, '../.env');

/** 读取 server/.env 里的 DATABASE_URL；没有配置时使用本地默认数据库。已经存在的环境变量不会被 .env 覆盖。 */
export function databaseUrl(): string {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  return (
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@127.0.0.1:5432/clip'
  );
}
