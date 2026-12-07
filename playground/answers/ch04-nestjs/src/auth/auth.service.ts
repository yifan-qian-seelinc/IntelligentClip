import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CredentialsDto } from './auth.dto.js';

const publicUser = { id: true, email: true, role: true } as const;

// 用户不存在时也做一次比较，让两种失败的耗时接近，防止通过响应时间猜出邮箱是否注册过
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

@Injectable()
export class AuthService {
  private readonly adminEmails: Set<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.adminEmails = new Set(
      (config.get<string>('ADMIN_EMAILS') ?? '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean),
    );
  }

  async register({ email, password }: CredentialsDto) {
    try {
      return await this.prisma.user.create({
        data: {
          email,
          passwordHash: await bcrypt.hash(password, 10),
          role: this.adminEmails.has(email) ? 'ADMIN' : 'USER',
        },
        select: publicUser,
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException('Email already registered');
      }
      throw err;
    }
  }

  async login({ email, password }: CredentialsDto) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');
    return {
      accessToken: await this.jwt.signAsync({ sub: user.id, role: user.role }),
    };
  }

  async me(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: publicUser,
    });
    if (!user) throw new UnauthorizedException('User no longer exists');
    return user;
  }
}
