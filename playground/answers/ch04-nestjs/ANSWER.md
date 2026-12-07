# 第 4 章 NestJS：答案

## 怎样算做对了

1. `pnpm test` 通过（标准答案有 5 个单元测试：`app.controller.spec.ts` 1 个，`todos.service.spec.ts` 4 个）。
2. `pnpm test:e2e` 的 48 个测试全部通过，**连续跑 3 次**都通过。
3. `pnpm exec tsc --noEmit` 没有类型错误（Vitest 只转译、不做类型检查，类型错了测试照样能跑过）。
4. `pnpm start:dev` 启动后，打开 http://localhost:3000/docs，点右上角的 Authorize 填入登录拿到的 token，能直接在页面上创建和查询 todo。
5. 访问 `/demo/boom` 时，**终端**里能看到 `Error: database password is hunter2` 的完整堆栈，而**响应**里只有 `Internal server error`。

标准答案的文件结构：

```text
src/
  app.module.ts              注册全局的过滤器、拦截器、管道和中间件
  app.controller.ts          GET /health
  setup-app.ts               Swagger
  common/
    all-exceptions.filter.ts 统一错误格式
    request-id.middleware.ts
    response-time.interceptor.ts
    validation.pipe.ts       ValidationPipe 的配置，以及把错误整理成 details 数组
    current-user.decorator.ts
    roles.guard.ts           @Roles() 和 RolesGuard
  prisma/prisma.service.ts   PrismaService 和全局的 PrismaModule
  demo/demo.controller.ts    第 2 步
  auth/                      第 3 步
  todos/                     第 4 步，包括 todos.service.spec.ts
  admin/admin.controller.ts  第 5 步
prisma/
  schema.prisma
  migrations/20260501000000_init/migration.sql
```

## 每一步的常见错误

### 第 1 步

| 写法 | 结果 |
| --- | --- |
| import 没写 `.js` 后缀 | 启动时报 `Cannot find module`。NestJS 12 是 ESM，`./app.service` 必须写成 `./app.service.js` |
| 中间件用 `forRoutes('*')` | Nest 11 起换成了新的路由语法，`*` 会报警告。要写成 `'*path'` 这种带名字的通配符 |
| 拦截器在 `next.handle()` 之前设置响应头 | 只能拿到开始时间，算不出耗时。要在 `pipe(tap(...))` 里设置 |
| 异常过滤器只 `@Catch(HttpException)` | 普通的 `Error` 不会被捕获，Nest 会返回它自己的默认格式，第 2 步的“未知异常返回 500”测试失败 |

### 第 2 步

| 写法 | 结果 |
| --- | --- |
| 没加 `@HttpCode(200)` | Nest 的 POST 默认返回 201 |
| `repeat` 的默认值写在控制器里：`dto.repeat ?? 1` | 能通过测试，但 Swagger 文档里看不到默认值。写在 DTO 上并开启 `transform: true`，默认值就会生效 |
| ValidationPipe 没有 `forbidNonWhitelisted` | 多余的字段被悄悄删掉，没有报错，测试“多余字段返回 400”失败 |
| 没写 `exceptionFactory` | 校验失败时 Nest 默认把错误放在 `message` 数组里，没有 `details`，测试检查 `details` 是数组时失败 |

### 第 3 步

| 写法 | 结果 |
| --- | --- |
| 用户不存在时直接返回 401，不做 bcrypt 比较 | 能通过测试。但 bcrypt 比较大约要 50 毫秒，攻击者通过响应时间就能分辨出邮箱是否注册过。标准答案在用户不存在时也拿一个假哈希比较一次 |
| 先 `findUnique` 查邮箱是否存在，再 `create` | 能通过测试，但两个请求同时注册同一个邮箱时，两次查询都返回“不存在”。应该依靠数据库的唯一约束，捕获 Prisma 的 `P2002` 错误 |
| 邮箱转小写写在 service 里 | 能用，但登录和注册都要记得转。写在 DTO 的 `@Transform` 里，所有用到这个 DTO 的地方都会生效 |
| JWT payload 里放了邮箱、密码哈希 | JWT 的 payload 只是 base64 编码，**不是加密**，任何人都能解码（测试就是这么解的）。只放用户 id 和角色 |
| `/auth/me` 直接返回 JWT 里的内容 | 拿不到邮箱；用户被删除后，旧的 token 仍然能返回数据。标准答案每次都从数据库查 |

### 第 4 步

| 写法 | 结果 |
| --- | --- |
| 只按 `createdAt` 排序 | 测试“列表分页和过滤”偶尔失败，原因和第 3 章一样，见 [3.2 的答案](../ch03-sql-prisma/02-prisma-todo/ANSWER.md) |
| `findUnique({ where: { id } })` 查出来，再判断 `todo.userId !== user.id` | 能通过测试，但“先查再判断”很容易在某个接口里漏掉判断。标准答案把 userId 直接写进 where 条件，查不到就是 404 |
| `update({ where: { id } })` | Bob 能改 Alice 的 todo。要用 `updateMany({ where: { id, userId } })`，再看影响的行数 |
| 返回整个 Prisma 对象 | 响应里有 `userId`，测试“创建、查询、修改、删除”失败 |
| `@Query('done') done: boolean` | 查询参数都是字符串，`"false"` 转成布尔值是 true |
| 在 `CurrentUser` 装饰器的类型导入上没写 `type` | 报 TS1272。开启 `isolatedModules` 和 `emitDecoratorMetadata` 后，在装饰器参数里用到的接口必须用 `import { type AuthUser }` 导入 |

### 第 5 步

| 写法 | 结果 |
| --- | --- |
| `@UseGuards(RolesGuard, JwtAuthGuard)` | 守卫按顺序执行，RolesGuard 运行时 `req.user` 还不存在，所有人都是 403，未登录的测试也期望 401 却得到 403 |
| 先查出所有用户，再对每个用户 `count` 一次 todo | 能通过测试，但这是典型的 N+1 查询：100 个用户就要查 101 次。标准答案用 `_count` 一次查完 |
| `reflector.get(ROLES_KEY, context.getHandler())` | 只能读到方法上的 `@Roles()`，写在类上的读不到。`getAllAndOverride` 会同时检查两处，方法上的优先 |

### 第 6 步

| 写法 | 结果 |
| --- | --- |
| 依赖 Swagger 的 CLI 插件自动生成字段说明 | `nest start` 时有效，但 Vitest 不经过 Nest CLI，测试“请求体 DTO 有字段说明”失败。要手动写 `@ApiProperty()` |
| 用 `@ApiProperty({ required: false })` 标注可选字段 | 能用。`@ApiPropertyOptional()` 是它的简写 |

## 讲解

### 一个请求在 NestJS 里经过了什么

```mermaid
flowchart LR
  req[请求] --> mw[中间件<br/>RequestId]
  mw --> guard[守卫<br/>JwtAuthGuard、RolesGuard]
  guard --> intBefore[拦截器前半段<br/>记录开始时间]
  intBefore --> pipe[管道<br/>ValidationPipe、ParseUUIDPipe]
  pipe --> handler[控制器方法]
  handler --> intAfter[拦截器后半段<br/>写 X-Response-Time]
  intAfter --> res[响应]
  guard -. 抛异常 .-> filter[异常过滤器]
  pipe -. 抛异常 .-> filter
  handler -. 抛异常 .-> filter
  filter --> res
```

| 环节 | 适合做什么 | 本章的例子 |
| --- | --- | --- |
| 中间件 | 和业务无关、只需要 req/res 的事 | 请求 id、日志、CORS |
| 守卫 | 决定“能不能进来” | 登录、角色 |
| 拦截器 | 在处理前后都要做点什么 | 计时、缓存、统一包装响应 |
| 管道 | 转换和校验参数 | DTO 校验、字符串转数字 |
| 异常过滤器 | 把异常变成响应 | 统一错误格式 |

### 为什么用 APP_FILTER 而不是 app.useGlobalFilters

`app.useGlobalFilters(new AllExceptionsFilter())` 是你自己 new 出来的对象，Nest 没法给它注入依赖。用 `{ provide: APP_FILTER, useClass: AllExceptionsFilter }` 注册，过滤器就由 Nest 容器创建，以后想在里面注入日志服务、配置服务都可以。另一个好处是 e2e 测试用 `Test.createTestingModule({ imports: [AppModule] })` 创建应用时，这些全局配置自动生效，不需要在测试里重复一遍。

### 依赖注入帮你做了什么

第 2 章你写的是 `createApp({ store: new InMemoryTodoStore() })`：手动创建依赖，再手动传进去。依赖少的时候没问题；但 TodosService 依赖 PrismaService，AuthService 依赖 PrismaService、JwtService、ConfigService，JwtService 又依赖配置……手动组装很快就会失控。NestJS 根据构造函数的参数类型，自动按正确的顺序创建所有对象，并保证每个服务只创建一个实例。单元测试里用 `{ provide: PrismaService, useValue: 假对象 }` 一行就能替换掉依赖。

### JWT 怎么提前失效

JWT 的优点是服务器不用存储任何状态，验证签名就知道是谁；缺点也来自这里：签发之后，在过期之前它一直有效。常见的做法：

- 有效期设短（标准答案是 1 小时），再配合一个存在数据库里、可以随时撤销的 refresh token
- 在用户表里加一个 `tokenVersion` 字段，放进 payload；改密码时加 1，旧 token 的版本号对不上就拒绝
- 维护一个黑名单（通常放在 Redis 里），代价是每个请求都要查一次

### 为什么用 bcrypt 而不是 SHA-256

SHA-256 设计得很快，一块显卡每秒能算几十亿次，泄露的密码哈希很快就能被暴力破解。bcrypt 故意设计得很慢（cost 为 10 时大约 50 毫秒算一次），并且每个密码都带一个随机的 salt，相同的密码存下来的哈希也不一样。
