import request from 'supertest';
import { createTestApp, type TestApp } from './helpers.js';

describe('第 6 步：Swagger 接口文档', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /docs 返回文档页面', async () => {
    const res = await request(app.getHttpServer()).get('/docs').expect(200);
    expect(res.text).toMatch(/swagger/i);
  });

  it('GET /docs-json 包含所有接口', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    expect(Object.keys(body.paths)).toEqual(
      expect.arrayContaining([
        '/health',
        '/auth/register',
        '/auth/login',
        '/auth/me',
        '/todos',
        '/todos/{id}',
        '/admin/users',
      ]),
    );
  });

  it('声明了 Bearer 认证，且 /todos 需要认证', async () => {
    const { body } = await request(app.getHttpServer()).get('/docs-json');
    const schemes = Object.values(body.components.securitySchemes ?? {});
    expect(schemes).toContainEqual(
      expect.objectContaining({ type: 'http', scheme: 'bearer' }),
    );
    expect(body.paths['/todos'].get.security).toBeDefined();
  });

  it('请求体 DTO 有字段说明', async () => {
    const { body } = await request(app.getHttpServer()).get('/docs-json');
    const ref: string =
      body.paths['/todos'].post.requestBody.content['application/json'].schema
        .$ref;
    const schema = body.components.schemas[ref.split('/').pop()!];
    expect(schema.properties).toHaveProperty('title');
    expect(schema.required).toContain('title');
  });
});
