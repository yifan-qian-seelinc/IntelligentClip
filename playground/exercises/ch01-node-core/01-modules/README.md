# 1.1 模块系统

所属：第 1 章第 2-3 天，约 2 小时。

## 读什么（每天不超过 20 分钟）

1. [Node 文档：Modules: ECMAScript modules](https://nodejs.org/api/esm.html)：读 "Enabling"、"import.meta" 下的 `import.meta.dirname` 和 `import.meta.url`、"Interoperability with CommonJS" 这几节。
2. [Node 文档：Modules: Packages](https://nodejs.org/api/packages.html)：只读 "Determining module system" 和 `"type"` 字段这两节。
3. [Node 文档：module.createRequire](https://nodejs.org/api/module.html#modulecreaterequirefilename)。
4. [Node 文档：url.fileURLToPath](https://nodejs.org/api/url.html#urlfileurltopathurl-options)。

## 怎么学

1. 先在终端里感受区别：
   - 新建 `a.cjs`，用 `module.exports` 导出一个对象；新建 `b.mjs`，用 `import` 导入它，运行 `node b.mjs`。
   - 反过来，用 `require` 加载一个 `.mjs` 文件，看看报什么错。
2. 读 `index.ts` 里每个函数的注释，再读 `index.test.ts`，弄清楚测试会传入什么参数、期望得到什么结果。
3. 运行 `pnpm s1:watch 01`，一题一题做。

## 题目

| 题 | 要写的函数 | 对应的测试 |
| --- | --- | --- |
| 1 | `getDirname` | getDirname 把 file URL 转成目录路径 |
| 2 | `loadLegacyConfig` | loadLegacyConfig 能在 ESM 中加载 CommonJS 文件 |
| 3 | `isEsmPackage` | isEsmPackage 根据 type 字段判断 |

## 做完之后

测试全部通过后，打开 [答案](../../../answers/ch01-node-core/01-modules/ANSWER.md)，对照讲解和自己的写法。卡住超过 30 分钟也可以先看答案的“常见错误”部分。
