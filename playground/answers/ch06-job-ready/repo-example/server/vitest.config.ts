import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // *.module.ts 里是控制器和模块装配，由 e2e 测试覆盖；单元测试只统计不依赖 HTTP 的逻辑
      exclude: [
        'src/generated/**',
        'src/main.ts',
        'src/setup-app.ts',
        '**/*.module.ts',
        '**/*.dto.ts',
        '**/*.spec.ts',
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
      },
    },
  },
});
