import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/**
 * 需要拿到 app 实例才能做的配置放在这里。main.ts 和 e2e 测试都会调用它，
 * 保证测试跑的和线上是同一套配置。全局的管道和过滤器在 CoreModule 里注册。
 */
export function configureApp(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('IntelligentClip API')
    .setDescription('IntelligentClip 浏览器插件的后端服务')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
