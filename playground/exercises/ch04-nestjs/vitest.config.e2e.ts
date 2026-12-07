import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // 所有 e2e 测试共用一个数据库，必须一个文件一个文件地跑
    fileParallelism: false,
    env: {
      JWT_SECRET: 'e2e-test-secret',
      ADMIN_EMAILS: 'admin@example.com',
    },
  },
});
