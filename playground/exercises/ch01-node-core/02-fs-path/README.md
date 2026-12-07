# 1.2 文件系统和路径

所属：第 1 章第 4-5 天，约 2 小时。

## 读什么

1. [Node 入门：Node.js File Paths](https://nodejs.org/en/learn/manipulating-files/nodejs-file-paths) 和 [Working with folders](https://nodejs.org/en/learn/manipulating-files/working-with-folders-in-nodejs)。
2. [Node 文档：fs Promises API](https://nodejs.org/api/fs.html#promises-api)：读 `readdir`（重点是 `withFileTypes`）、`readFile`、`writeFile`、`mkdir`（`recursive`）、`rename` 这几个函数。
3. [Node 文档：path](https://nodejs.org/api/path.html)：读 `join`、`resolve`、`relative`、`sep`，把 `join` 和 `resolve` 的区别搞清楚。
4. [Node 文档：Common system errors](https://nodejs.org/api/errors.html#common-system-errors)：认识 `ENOENT`、`EACCES`、`EEXIST`。
5. 拓展：[OWASP：Path Traversal](https://owasp.org/www-community/attacks/Path_Traversal)，了解什么是路径穿越攻击。

## 怎么学

1. 先在 REPL 里试 `path.resolve("/srv/uploads", "../../etc/passwd")`，看看结果是什么。
2. 思考 `safeJoin` 为什么不能用 `startsWith(base)` 来判断，用 `"/srv/uploads-evil"` 这个例子验证一下。
3. 第 4 天做题 1、2，第 5 天做题 3、4。

## 题目

| 题 | 要写的函数 | 对应的测试 |
| --- | --- | --- |
| 1 | `listFilesRecursive` | 递归查找并排序 |
| 2 | `safeJoin` | 允许正常路径、拒绝路径穿越 |
| 3 | `readJsonOrDefault` | 文件不存在时返回默认值、正常读取、不吞掉 JSON 格式错误 |
| 4 | `writeFileAtomic` | 自动建目录，且不留临时文件 |

## 做完之后

对照 [答案](../../../answers/ch01-node-core/02-fs-path/ANSWER.md)。
