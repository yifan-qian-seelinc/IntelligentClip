import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup-env.ts'],
    // 所有 e2e 测试共用一个数据库、一个 Redis 和固定端口的模拟服务，必须一个文件一个文件地跑
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 30_000,
    env: {
      JWT_SECRET: 'e2e-test-secret',
      ADMIN_EMAILS: 'admin@example.com',
      // 下面两个地址由 test/mocks 里的模拟服务监听，不会真的去请求大模型和飞书
      OPENAI_BASE_URL: 'http://127.0.0.1:47811/v1',
      OPENAI_API_KEY: 'sk-test-secret-key',
      AI_MODELS: 'test-model,test-model-pro',
      AI_RATE_LIMIT: '5',
      FEISHU_BASE_URL: 'http://127.0.0.1:47812',
      ENCRYPTION_KEY:
        '5f2b8c1e9a7d4f6b3e0c8a1d7f5b9e2c4a6d8f0b1c3e5a7d9f2b4c6e8a0d1f3b',
      EXPORT_BACKOFF_MS: '50',
    },
  },
});
