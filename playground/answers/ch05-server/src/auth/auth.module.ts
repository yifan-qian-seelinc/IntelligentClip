import {
  Body,
  Controller,
  createParamDecorator,
  type ExecutionContext,
  Get,
  HttpCode,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { AuthGuard, PassportModule, PassportStrategy } from '@nestjs/passport';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import bcrypt from 'bcryptjs';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length } from 'class-validator';
import type { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../core/core.module.js';
import type { Role } from '../generated/prisma/client.js';

export interface AuthUser {
  id: string;
  role: Role;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<Request>().user as AuthUser,
);

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

@Injectable()
class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: { sub: string; role: Role }): AuthUser {
    return { id: payload.sub, role: payload.role };
  }
}

class CredentialsDto {
  @ApiProperty({ example: 'alice@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @Length(8, 72)
  password: string;
}

const publicUser = { id: true, email: true, role: true } as const;
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

@ApiTags('auth')
@Controller('auth')
class AuthController {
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

  /** 邮箱重复时 Prisma 抛 P2002，由全局过滤器转成 409。 */
  @Post('register')
  async register(@Body() { email, password }: CredentialsDto) {
    return this.prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(password, 10),
        role: this.adminEmails.has(email) ? 'ADMIN' : 'USER',
      },
      select: publicUser,
    });
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() { email, password }: CredentialsDto) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');
    return {
      accessToken: await this.jwt.signAsync({ sub: user.id, role: user.role }),
    };
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: AuthUser) {
    const found = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: publicUser,
    });
    if (!found) throw new UnauthorizedException('User no longer exists');
    return found;
  }
}

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        // 插件里重新登录比较麻烦，所以有效期比第 4 章长；代价是 token 泄露后能用更久
        signOptions: { expiresIn: '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [JwtStrategy],
})
export class AuthModule {}
