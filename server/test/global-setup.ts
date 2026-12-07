import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { RedisMemoryServer } from 'redis-memory-server';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    databaseUrl: string;
    redisUrl: string;
  }
}

const execFileAsync = promisify(execFile);

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address() as { port: number };
      srv.close(() => resolve(port));
    });
  });
}

/**
 * e2e 测试开始前，在内存里启动一个 PostgreSQL（PGlite）和一个 Redis，
 * 并执行 prisma/migrations 里的迁移。测试结束后全部销毁，不需要 Docker，也不会碰你的开发数据库。
 */
export default async function setup(project: TestProject) {
  const db = await PGlite.create();
  const pgPort = await freePort();
  const pgServer = new PGLiteSocketServer({
    db,
    host: '127.0.0.1',
    port: pgPort,
    maxConnections: 20,
  });
  await pgServer.start();
  const databaseUrl = `postgresql://postgres:postgres@127.0.0.1:${pgPort}/postgres`;

  const root = join(import.meta.dirname, '..');
  if (existsSync(join(root, 'prisma/migrations'))) {
    try {
      // 必须用异步的 execFile：PGlite 跑在当前进程里，同步等待会让它无法响应迁移命令
      await execFileAsync(
        join(root, 'node_modules/.bin/prisma'),
        ['migrate', 'deploy'],
        { cwd: root, env: { ...process.env, DATABASE_URL: databaseUrl } },
      );
    } catch (err) {
      const e = err as { stdout?: string; stderr?: string };
      console.error(e.stdout ?? '', e.stderr ?? '');
      await pgServer.stop();
      await db.close();
      throw new Error('prisma migrate deploy 执行失败，见上面的输出');
    }
  } else {
    console.warn(
      '\n还没有 prisma/migrations：先在 schema.prisma 里定义模型并执行 pnpm db:migrate --name init\n',
    );
  }

  const redis = await RedisMemoryServer.create();
  const redisUrl = `redis://${await redis.getHost()}:${await redis.getPort()}`;

  project.provide('databaseUrl', databaseUrl);
  project.provide('redisUrl', redisUrl);

  return async () => {
    await redis.stop();
    await pgServer.stop();
    await db.close();
  };
}
