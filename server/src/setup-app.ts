import type { INestApplication } from '@nestjs/common';

/**
 * 需要拿到 app 实例才能做的配置放在这里。main.ts 和 e2e 测试都会调用它，
 * 保证测试跑的和线上是同一套配置。
 *
 * TODO（第 13 周）：如果阶段 4 你在这里注册了全局管道、过滤器，一起搬过来。
 * TODO（第 19 周）：在这里配置 Swagger，文档页面挂在 /docs，JSON 在 /docs-json。
 */
export function configureApp(_app: INestApplication) {}
