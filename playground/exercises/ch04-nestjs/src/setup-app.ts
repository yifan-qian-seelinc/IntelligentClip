import type { INestApplication } from '@nestjs/common';

/**
 * 需要拿到 app 实例才能做的配置放在这里。main.ts 和 e2e 测试都会调用它，
 * 保证测试跑的和线上是同一套配置。
 *
 * 全局的管道、过滤器、拦截器既可以在这里用 app.useGlobalXxx() 注册，
 * 也可以在 AppModule 里用 APP_PIPE / APP_FILTER / APP_INTERCEPTOR 注册，两种方式都能通过测试。
 * 想一想它们的区别：哪种方式能让全局拦截器使用依赖注入？
 *
 * TODO（第 6 步）：在这里配置 Swagger，文档页面挂在 /docs，JSON 在 /docs-json。
 */
export function configureApp(app: INestApplication) {}
