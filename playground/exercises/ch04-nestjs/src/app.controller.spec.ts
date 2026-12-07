import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

// 单元测试示例：只测 AppController 自己，依赖的 AppService 用假对象替换。
// e2e 测试（test/ 目录）则是启动整个应用，从 HTTP 请求测起。
// 第 1 步把 getHello 改成 health 之后，记得同步修改这个测试。
describe('AppController', () => {
  let appController: AppController;
  const appService = { getHello: vi.fn(() => 'mocked') };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: AppService, useValue: appService }],
    }).compile();

    appController = app.get(AppController);
  });

  it('getHello 直接返回 AppService 的结果', () => {
    expect(appController.getHello()).toBe('mocked');
    expect(appService.getHello).toHaveBeenCalledOnce();
  });
});
