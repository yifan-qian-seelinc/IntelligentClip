# 1.3 process 和环境变量：答案

## 怎样算做对了

`pnpm s1 03` 的 9 个测试全部通过（非法 PORT 的那个测试会用 5 个值各跑一次）。标准答案：[index.ts](./index.ts)

错误信息要能直接定位问题，比如：

```text
Invalid PORT: "abc", expected an integer between 1 and 65535
OPENAI_API_KEY is required when NODE_ENV is production
```

## 常见错误

| 写法 | 结果 |
| --- | --- |
| `Number(env.PORT) \|\| 3000` | `PORT=abc` 时悄悄变成 3000，没有报错 |
| `parseInt(env.PORT)` | `parseInt("3000.5")` 得到 3000，`parseInt("80abc")` 得到 80，都没有报错 |
| `env.PORT ?? "3000"` 之后只检查 `Number.isInteger` | `PORT=""` 时 `Number("")` 是 0，会走到范围检查；如果你的范围检查写成了 `port > 65535`，0 就被放行了 |
| `if (!env.PORT) 用默认值` | `PORT=""` 也会被当成“没设置”。题目要求空字符串也要报错，因为它通常意味着配置写错了 |
| 直接读 `process.env` | 测试没法在不污染全局状态的情况下传入不同的配置 |

## 讲解

- **为什么配置要在启动时一次性校验**：这叫“fail fast”。配置错了，就让服务在启动时立刻退出并给出清楚的提示，而不是运行几个小时后，在某个请求里因为 `undefined` 才崩掉。阶段 4 里 `@nestjs/config` 的 `validate` 选项做的就是同一件事。
- **为什么要传入 env 而不是直接读 `process.env`**：这是依赖注入最朴素的形式，函数只依赖参数，测试时想传什么就传什么。
- **为什么生产环境必须有 Key**：开发环境允许没有 Key，方便你在不调用 AI 的情况下开发其他功能；生产环境没有 Key 就是配置事故，必须拦住。
- **12-Factor 的原则**：配置和代码分开，放在环境变量里。同一份代码部署到测试环境和生产环境，只需要换环境变量。`.env` 文件只是本地开发时的便利，**绝不能提交到 git**。
- 进阶：变量多起来以后，可以用 Zod 写一个 schema 来校验整个 env，第 2 章会学到 Zod。
