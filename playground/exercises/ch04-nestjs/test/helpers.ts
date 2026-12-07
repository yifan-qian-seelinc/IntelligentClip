import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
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

/** 清空数据库。表名按 README 的约定：users、todos。 */
export async function resetDb(): Promise<void> {
  const client = new pg.Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    await client.query('TRUNCATE TABLE todos, users CASCADE');
  } finally {
    await client.end();
  }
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
