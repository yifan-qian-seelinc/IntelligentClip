import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateTodoDto,
  ListTodosQuery,
  UpdateTodoDto,
} from './todos.dto.js';

/** 响应里只有这几个字段，userId 和 seq 不对外暴露。 */
const publicTodo = {
  id: true,
  title: true,
  done: true,
  createdAt: true,
} as const;

@Injectable()
export class TodosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, { page, pageSize, done }: ListTodosQuery) {
    const where = {
      userId,
      ...(done === undefined ? {} : { done: done === 'true' }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.todo.findMany({
        where,
        select: publicTodo,
        orderBy: [{ createdAt: 'asc' }, { seq: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.todo.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  create(userId: string, dto: CreateTodoDto) {
    return this.prisma.todo.create({
      data: { ...dto, userId },
      select: publicTodo,
    });
  }

  /** 查不到和不属于自己都返回 404，不让对方知道这条数据是否存在。 */
  async get(userId: string, id: string) {
    const todo = await this.prisma.todo.findFirst({
      where: { id, userId },
      select: publicTodo,
    });
    if (!todo) throw new NotFoundException('Todo not found');
    return todo;
  }

  async update(userId: string, id: string, dto: UpdateTodoDto) {
    const { count } = await this.prisma.todo.updateMany({
      where: { id, userId },
      data: dto,
    });
    if (count === 0) throw new NotFoundException('Todo not found');
    return this.get(userId, id);
  }

  async remove(userId: string, id: string) {
    const { count } = await this.prisma.todo.deleteMany({
      where: { id, userId },
    });
    if (count === 0) throw new NotFoundException('Todo not found');
  }
}
