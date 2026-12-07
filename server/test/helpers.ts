import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Redis } from 'ioredis';
import pg from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { databaseUrl } from '../src/database-url.js';
import { configureApp } from '../src/setup-app.js';

export type TestApp = INestApplication<App>;

/** 和 main.ts 用同一套配置创建应用，保证测试的就是线上会跑的东西。 */
export async function createTestApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<TestApp>();
  configureApp(app);
  await app.init();
  return app;
}

export async function queryDb<T extends pg.QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const client = new pg.Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    return (await client.query<T>(sql, params)).rows;
  } finally {
    await client.end();
  }
}

/** 清空数据库里你建的所有表（保留迁移记录），并清空 Redis。 */
export async function resetDb(): Promise<void> {
  const tables = await queryDb<{ tablename: string }>(
    `SELECT tablename FROM pg_tables
     WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
  );
  if (tables.length) {
    const names = tables.map((t) => `"${t.tablename}"`).join(', ');
    await queryDb(`TRUNCATE TABLE ${names} CASCADE`);
  }
  const redis = new Redis(process.env.REDIS_URL!);
  try {
    await redis.flushall();
  } finally {
    redis.disconnect();
  }
}

export const PASSWORD = 'correct-horse-battery';

/** 注册并登录，返回可以直接放进 Authorization 头的值。 */
export async function signUp(app: TestApp, email: string): Promise<string> {
  await request(app.getHttpServer())
    .post('/auth/register')
    .send({ email, password: PASSWORD })
    .expect(201);
  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(200);
  return `Bearer ${res.body.accessToken}`;
}

/** 一条合法的剪藏请求体，字段和插件的 Clip 类型一致。 */
export function clipInput(overrides: Record<string, unknown> = {}) {
  return {
    source: 'webpage',
    url: 'https://example.com/a',
    title: '一篇文章',
    rawTextSnippet: '文章开头的一段文字',
    summary: '这篇文章讲了什么',
    keyPoints: ['要点一', '要点二'],
    tags: ['node'],
    ...overrides,
  };
}

/** 把一段 SSE 文本解析成每个事件 data 字段里的 JSON。 */
export function parseSse(text: string): any[] {
  return text
    .split('\n\n')
    .map((block) =>
      block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .join('\n'),
    )
    .filter(Boolean)
    .map((data) => JSON.parse(data));
}

/** 每隔 interval 毫秒执行一次 check，直到它返回真值或超时。 */
export async function waitFor<T>(
  check: () => Promise<T | undefined | null | false>,
  { timeout = 8000, interval = 50 } = {},
): Promise<T> {
  const deadline = Date.now() + timeout;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > deadline) throw new Error('waitFor 超时');
    await new Promise((r) => setTimeout(r, interval));
  }
}
