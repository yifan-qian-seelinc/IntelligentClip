import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { TodosService } from './todos.service.js';

// 单元测试不连数据库：用假的 PrismaService 记录调用参数，验证每个查询都带上了 userId。
describe('TodosService', () => {
  const prisma = {
    $transaction: vi.fn((queries: Promise<unknown>[]) => Promise.all(queries)),
    todo: {
      findMany: vi.fn(async () => []),
      count: vi.fn(async () => 0),
      findFirst: vi.fn(async () => null as unknown),
      create: vi.fn(async () => ({})),
      updateMany: vi.fn(async () => ({ count: 0 })),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    },
  };
  let service: TodosService;

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [TodosService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(TodosService);
  });

  it('列表查询和计数都按 userId 过滤', async () => {
    await service.list('u1', { page: 2, pageSize: 10, done: 'true' });
    expect(prisma.todo.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'u1', done: true },
        skip: 10,
        take: 10,
      }),
    );
    expect(prisma.todo.count).toHaveBeenCalledWith({
      where: { userId: 'u1', done: true },
    });
  });

  it('创建时写入当前用户的 id', async () => {
    await service.create('u1', { title: 't' });
    expect(prisma.todo.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: { title: 't', userId: 'u1' } }),
    );
  });

  it('查询单个 todo 时同时匹配 id 和 userId，查不到抛 404', async () => {
    await expect(service.get('u1', 't1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.todo.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 't1', userId: 'u1' } }),
    );
  });

  it('修改和删除别人的 todo 时影响 0 行，抛 404', async () => {
    await expect(
      service.update('u1', 't1', { done: true }),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove('u1', 't1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.todo.updateMany).toHaveBeenCalledWith({
      where: { id: 't1', userId: 'u1' },
      data: { done: true },
    });
    expect(prisma.todo.deleteMany).toHaveBeenCalledWith({
      where: { id: 't1', userId: 'u1' },
    });
  });
});
