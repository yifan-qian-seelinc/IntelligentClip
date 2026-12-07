import { Controller, Get, Module, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt.strategy.js';
import { Roles, RolesGuard } from '../common/roles.guard.js';
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('users')
  async users() {
    const users = await this.prisma.user.findMany({
      orderBy: { email: 'asc' },
      select: {
        id: true,
        email: true,
        role: true,
        _count: { select: { todos: true } },
      },
    });
    return users.map(({ _count, ...user }) => ({
      ...user,
      todoCount: _count.todos,
    }));
  }
}

@Module({ controllers: [AdminController] })
export class AdminModule {}
