// 没有 Docker 时的替代方案：在一个进程里启动 PostgreSQL（PGlite，数据存在 .pglite-data）和 Redis。
// 用法：pnpm infra:lite，然后另开一个终端执行 pnpm db:migrate 和 pnpm start:dev。按 Ctrl+C 停止。
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { RedisMemoryServer } from 'redis-memory-server';

const db = await PGlite.create({ dataDir: new URL('../.pglite-data', import.meta.url).pathname });
const pg = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 5432, maxConnections: 20 });
await pg.start();
console.log('PostgreSQL (PGlite)  postgresql://postgres:postgres@127.0.0.1:5432/clip');

const redis = await RedisMemoryServer.create({ instance: { port: 6379 } });
console.log(`Redis                redis://${await redis.getHost()}:${await redis.getPort()}`);
console.log('按 Ctrl+C 停止');

const stop = async () => {
  await redis.stop();
  await pg.stop();
  await db.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
