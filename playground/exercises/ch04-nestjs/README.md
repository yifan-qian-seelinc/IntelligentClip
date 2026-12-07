# 第 4 章：NestJS（第 9-12 周）

每一步都写了“读什么”，答案在 [answers/ch04-nestjs](../../answers/ch04-nestjs/ANSWER.md)。

目标：用 NestJS 重写待办事项 API，加上注册登录、按角色的权限控制、测试和 Swagger 文档。

这是一个独立的 NestJS 12 项目，由 `nest new` 生成，有自己的依赖。和前几个阶段相比，有几点不同：

- NestJS 12 只支持 ESM：相对路径的 import 必须写 `.js` 后缀，即使源文件是 `.ts`
- 官方模板的测试框架已经从 Jest 换成了 Vitest，用法几乎一样，只是 `jest.fn()` 要写成 `vi.fn()`
- 你会大量用到装饰器（`@Controller`、`@Get`、`@Injectable`），它们是 NestJS 依赖注入的基础

## 准备

```bash
cd playground/exercises/ch04-nestjs
nvm use 24
pnpm install
cp .env.example .env
```

启动数据库（二选一）。**如果阶段 3 的数据库还开着，先关掉，两者都占用 5432 端口。**

```bash
pnpm db          # 方式 A：Docker，和阶段 3 共用一个容器，数据库名是 stage4（Prisma 会自动创建）
pnpm db:lite     # 方式 B：PGlite，会占住终端，数据保存在 .pglite-data
```

常用命令：

```bash
pnpm start:dev        # 启动开发服务器，改代码后自动重启
pnpm test             # 单元测试（src 下的 *.spec.ts）
pnpm test:e2e         # e2e 测试（test 下的 *.e2e-spec.ts），这是每一步的验收标准
pnpm test:e2e 03      # 只跑第 3 步的测试
pnpm db:migrate       # 修改 schema.prisma 之后生成迁移
pnpm db:studio        # 在浏览器里查看数据库
```

推荐用 Nest CLI 生成代码骨架，比如 `pnpm nest g module todos`、`pnpm nest g controller todos`、`pnpm nest g service todos`。

## 六个步骤

每一步对应 `test/` 下的一个测试文件。按顺序做，每一步的测试全部通过再进入下一步。

### 第 1 步：模块、控制器、中间件、拦截器（`01-basics`）

读什么：NestJS 文档 Overview 下的 [First steps](https://docs.nestjs.com/first-steps)、[Controllers](https://docs.nestjs.com/controllers)、[Providers](https://docs.nestjs.com/providers)、[Modules](https://docs.nestjs.com/modules)、[Middleware](https://docs.nestjs.com/middleware)、[Interceptors](https://docs.nestjs.com/interceptors) 的前半部分（读到 "Response mapping"）、[Exception filters](https://docs.nestjs.com/exception-filters)。

题目：

- 把模板里的 `GET /` 改成 `GET /health`，返回 `{"status":"ok"}`，并同步修改 `src/app.controller.spec.ts`
- 写一个**中间件**：请求头里有 `X-Request-Id` 就原样返回，没有就生成一个 uuid，放进响应头
- 写一个**拦截器**：在响应头 `X-Response-Time` 里写上处理耗时，格式如 `3ms`
- 写一个**全局异常过滤器**：所有错误统一返回 `{ "error": { "code", "message", "details"? } }`，格式和阶段 2 一样。状态码和 code 的对应关系：400 对应 `VALIDATION_ERROR`，401 对应 `UNAUTHORIZED`，403 对应 `FORBIDDEN`，404 对应 `NOT_FOUND`，409 对应 `CONFLICT`，500 对应 `INTERNAL_ERROR`

### 第 2 步：DTO、管道（`02-validation`）

读什么：[Pipes](https://docs.nestjs.com/pipes)（重点是内置的 `ParseIntPipe`、`ParseUUIDPipe`）、Techniques 下的 [Validation](https://docs.nestjs.com/techniques/validation)、[class-validator 的装饰器列表](https://github.com/typestack/class-validator#validation-decorators)。

题目：

- 新建 `DemoController`，挂在 `/demo` 下：
  - `POST /demo/echo`：请求体 `{ message: 1-100 个字符, repeat?: 1-5 的整数 }`，返回 `{ result: message 重复 repeat 次 }`，状态码 200
  - `GET /demo/items/:id`：用 `ParseIntPipe` 把 id 转成数字，返回 `{ id, type: typeof id }`
  - `GET /demo/boom`：直接 `throw new Error(...)`，用来验证 500 不会泄露内部信息
- 配置全局 `ValidationPipe`：去掉 DTO 里没声明的字段，遇到多余字段就报错，并自动做类型转换
- 校验失败时，`details` 是一个数组，内容是各个字段的错误信息

### 第 3 步：Prisma、注册登录、JWT（`03-auth`）

读什么：Techniques 下的 [Configuration](https://docs.nestjs.com/techniques/configuration)（只读到 "Custom configuration files" 之前）；Recipes 下的 [Prisma](https://docs.nestjs.com/recipes/prisma)；Security 下的 [Authentication](https://docs.nestjs.com/security/authentication) 和 [Encryption and Hashing](https://docs.nestjs.com/security/encryption-and-hashing)；Recipes 下的 [Passport](https://docs.nestjs.com/recipes/passport) 中关于 JWT 的部分；[jwt.io 的 JWT 介绍](https://jwt.io/introduction)。

题目：

- 按 `prisma/schema.prisma` 里的注释定义模型，然后 `pnpm db:migrate --name init`
- 写一个全局的 `PrismaModule`，提供 `PrismaService`。Prisma 7 需要传入数据库驱动适配器，写法如下：

  ```ts
  import { PrismaPg } from '@prisma/adapter-pg';
  import { databaseUrl } from '../database-url.js';
  import { PrismaClient } from '../generated/prisma/client.js';

  // 在 @Injectable() 类的构造函数里：
  super({ adapter: new PrismaPg({ connectionString: databaseUrl() }) });
  ```

- 用 `@nestjs/config` 读取 `JWT_SECRET` 和 `ADMIN_EMAILS`
- `POST /auth/register`：`{ email, password }`，返回 201 和 `{ id, email, role }`
  - 邮箱统一转小写，密码至少 8 位，用 `bcryptjs` 加密后再存库
  - 邮箱已存在返回 409；邮箱在 `ADMIN_EMAILS` 里的用户，角色是 ADMIN
- `POST /auth/login`：返回 200 和 `{ accessToken }`。JWT 的 payload 是 `{ sub: 用户 id, role }`
  - 邮箱不存在和密码错误要返回**完全一样**的 401，不能让人通过响应猜出哪些邮箱注册过
- `GET /auth/me`：需要登录，返回当前用户的 `{ id, email, role }`
- 用 `@nestjs/passport` 和 `passport-jwt` 实现 JWT 守卫

### 第 4 步：带登录的待办事项 API（`04-todos`）

读什么：[Custom decorators](https://docs.nestjs.com/custom-decorators)、Fundamentals 下的 [Testing](https://docs.nestjs.com/fundamentals/testing)（读 "Unit testing" 和 "Testing utilities" 两节）。

题目：

- 接口和阶段 2 一样，但所有接口都需要登录，并且每个用户只能看到自己的数据
- 访问别人的 todo 返回 **404 而不是 403**：403 等于告诉对方"这条数据存在，只是你没权限"
- 路径里的 id 用 `ParseUUIDPipe` 校验，不是 uuid 返回 400（阶段 2 这里返回的是 404）
- 响应里的 Todo 只有 `id、title、done、createdAt`，不能带 `userId`
- 自己写一个自定义参数装饰器 `@CurrentUser()`，从请求中取出当前登录用户
- **自己补单元测试**：给 `TodosService` 写一个 `todos.service.spec.ts`，用假的 `PrismaService` 验证"查询时一定带上 userId 条件"

### 第 5 步：基于角色的权限控制（`05-rbac`）

读什么：[Guards](https://docs.nestjs.com/guards)（重点读 "Setting roles per handler"）、Security 下的 [Authorization](https://docs.nestjs.com/security/authorization) 中的 "Basic RBAC implementation" 一节、Fundamentals 下的 [Execution context](https://docs.nestjs.com/fundamentals/execution-context) 中关于 `Reflector` 的部分。

题目：

- 写一个 `@Roles(...)` 装饰器和一个 `RolesGuard`：前者用 `SetMetadata` 记录允许的角色，后者用 `Reflector` 读出来做判断
- `GET /admin/users`：只有 ADMIN 能访问，返回所有用户和各自的 todo 数量（`todoCount`），按邮箱排序；普通用户返回 403

### 第 6 步：Swagger 接口文档（`06-swagger`）

读什么：OpenAPI 下的 [Introduction](https://docs.nestjs.com/openapi/introduction)、[Types and parameters](https://docs.nestjs.com/openapi/types-and-parameters)、[Security](https://docs.nestjs.com/openapi/security)。

题目：

- 在 `src/setup-app.ts` 里用 `@nestjs/swagger` 生成文档：页面挂在 `/docs`，JSON 在 `/docs-json`
- 声明 Bearer 认证，并给需要登录的控制器加上 `@ApiBearerAuth()`
- 给 DTO 的字段加上 `@ApiProperty()`（在 Vitest 里 Swagger 的 CLI 插件不生效，要手动写）
- 启动服务后打开 http://localhost:3000/docs，直接在页面上登录并调用接口

## 每日安排（每天 1 小时）

| 周 | 内容 |
| --- | --- |
| 第 9 周 | 读官方文档 Overview 部分：First steps、Controllers、Providers、Modules、Middleware。完成第 1 步 |
| 第 10 周 | 读 Exception filters、Pipes、Guards、Interceptors，画一张请求生命周期图。完成第 2 步，开始第 3 步的 Prisma 部分 |
| 第 11 周 | 读 Security 下的 Authentication、Authorization，以及 Techniques 下的 Configuration、Validation。完成第 3、4 步 |
| 第 12 周 | 读 OpenAPI 和 Fundamentals 下的 Testing。完成第 5、6 步，补单元测试，阶段总结 |

## 阅读资料

- [NestJS 官方文档](https://docs.nestjs.com)：Overview 必读，Techniques 和 Security 按上面的安排读
- [NestJS 中文文档](https://nest.nodejs.cn)：英文吃力时对照着看，但版本可能落后，以英文版为准
- [JWT 介绍](https://jwt.io/introduction)：理解 JWT 由哪三部分组成，以及为什么不能往 payload 里放敏感信息

## 自测问题

1. 依赖注入解决了什么问题？对比阶段 2 的 `createApp({ store })`，NestJS 帮你自动做了什么？
2. 一个请求依次经过中间件、守卫、拦截器、管道、控制器、异常过滤器，它们分别适合做什么？
3. JWT 和 Session 各有什么优缺点？JWT 签发之后，怎么让它提前失效？
4. 为什么密码要用 bcrypt，而不是 SHA-256？
5. 单元测试和 e2e 测试各自适合测什么？
