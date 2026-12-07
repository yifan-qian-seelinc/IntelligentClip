import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * 需要拿到 app 实例才能做的配置放在这里。main.ts 和 e2e 测试都会调用它，
 * 保证测试跑的和线上是同一套配置。
 *
 * 全局的管道、过滤器、拦截器都在 AppModule 里用 APP_PIPE / APP_FILTER / APP_INTERCEPTOR 注册，
 * 这样它们由 Nest 容器创建，可以注入其他服务；app.useGlobalXxx() 传入的是你自己 new 出来的实例，做不到这一点。
 */
export function configureApp(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Todo API')
    .setDescription('第 4 章：NestJS 待办事项 API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
