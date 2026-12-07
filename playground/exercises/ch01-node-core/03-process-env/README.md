# 1.3 process 和环境变量

所属：第 1 章第 6 天，约 1 小时。

## 读什么

1. [Node 入门：How to read environment variables](https://nodejs.org/en/learn/command-line/how-to-read-environment-variables-from-nodejs)。
2. [Node 文档：process.env](https://nodejs.org/api/process.html#processenv)、[process.argv](https://nodejs.org/api/process.html#processargv)、[process.exitCode](https://nodejs.org/api/process.html#processexitcode_1)。
3. [The Twelve-Factor App：配置](https://12factor.net/zh_cn/config)：只有一页，读完它。

## 怎么学

1. 在终端执行 `PORT=abc node -e "console.log(process.env.PORT, typeof process.env.PORT)"`，你会发现环境变量永远是字符串。
2. 思考：配置错误时为什么要在启动时就报错，而不是等到用的时候再报？
3. 做题。

## 题目

| 题 | 要写的函数 | 对应的测试 |
| --- | --- | --- |
| 1 | `loadConfig` 的默认值 | 没有设置时使用默认值 |
| 2 | 解析 PORT | 解析 PORT 为数字；非法 PORT 要抛错并指明变量名（5 种非法值） |
| 3 | 校验 NODE_ENV | 非法 NODE_ENV 要抛错 |
| 4 | 生产环境的必填项 | production 环境必须提供 OPENAI_API_KEY |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/03-process-env/ANSWER.md)。
