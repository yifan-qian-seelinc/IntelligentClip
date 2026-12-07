# 1.1 模块系统：答案

## 怎样算做对了

`pnpm s1 01` 的 3 个测试全部通过：

- getDirname 把 file URL 转成目录路径
- loadLegacyConfig 能在 ESM 中加载 CommonJS 文件
- isEsmPackage 根据 type 字段判断

再手动检查一项：在 `index.ts` 里 `console.log(getDirname(import.meta.url))`，打印出来的应该是 `.../01-modules`，而不是 `file:///...`。

标准答案：[index.ts](./index.ts)

## 常见错误

| 写法 | 结果 |
| --- | --- |
| `new URL(metaUrl).pathname` 再取目录 | 在 macOS 上能通过，但路径里有空格或中文时会变成 `%20` 这样的编码；在 Windows 上会多出一个 `/C:/`。所以要用 `fileURLToPath` |
| 直接写 `require("./legacy-config.cjs")` | ESM 里没有 `require`，报 `require is not defined` |
| `createRequire` 的参数传 `__dirname` | ESM 里也没有 `__dirname`。参数应该传 `import.meta.url`，这个 require 会以当前文件为基准解析相对路径 |
| `await import("./legacy-config.cjs")` | 能用，但返回的是 `{ default: {...} }`，而且函数会变成异步的，和题目要求的同步签名不符 |
| `isEsmPackage` 写成 `pkg.type !== "commonjs"` | 没有 `type` 字段时会返回 true，但 Node 默认把这种包当 CommonJS 处理 |

## 讲解

- **为什么 ESM 里没有 `__dirname`**：ESM 的设计目标之一是浏览器和 Node 通用，而浏览器里的模块是用 URL 标识的，没有“文件路径”这个概念，所以 ESM 只提供 `import.meta.url`。Node 20.11 之后新增了 `import.meta.dirname` 和 `import.meta.filename`，新代码可以直接用它们；这道题让你手写一遍，是为了理解它们背后做了什么。
- **ESM 和 CommonJS 怎么互相调用**：
  - ESM 导入 CommonJS：可以直接 `import`，`module.exports` 会变成默认导出；也可以像本题这样用 `createRequire`。
  - CommonJS 导入 ESM：Node 22 之前只能用异步的 `import()`；Node 22.12 起，没有使用顶层 await 的 ESM 也可以直接 `require`。
- **`"type": "module"` 决定的是 `.js` 文件按哪种模块解析**。`.mjs` 永远是 ESM，`.cjs` 永远是 CommonJS，跟这个字段无关。这也是练习里配置文件用 `.cjs` 后缀的原因。
