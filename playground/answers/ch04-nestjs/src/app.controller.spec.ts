import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;
  const appService = { health: vi.fn(() => ({ status: 'ok' as const })) };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: AppService, useValue: appService }],
    }).compile();

    appController = app.get(AppController);
  });

  it('health 直接返回 AppService 的结果', () => {
    expect(appController.health()).toEqual({ status: 'ok' });
    expect(appService.health).toHaveBeenCalledOnce();
  });
});
