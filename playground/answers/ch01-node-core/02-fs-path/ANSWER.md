# 1.2 文件系统和路径：答案

## 怎样算做对了

`pnpm s1 02` 的 7 个测试全部通过。标准答案：[index.ts](./index.ts)

再手动验证一下 `safeJoin`，下面三种调用都应该抛错：

```ts
safeJoin("/srv/uploads", "../../etc/passwd")   // 穿越到上级目录
safeJoin("/srv/uploads", "/etc/passwd")        // 传入绝对路径
safeJoin("/srv/uploads", "../uploads-evil/a")  // 目标目录名以 base 开头，但不在 base 里面
```

## 常见错误

| 写法 | 结果 |
| --- | --- |
| `listFilesRecursive` 返回绝对路径，或者用 `\` 分隔 | 测试期望相对路径、用 `/` 分隔。在 Windows 上 `path.relative` 返回的是 `\`，所以要统一替换 |
| 忘了 `sort()` | 不同的文件系统里 `readdir` 返回的顺序不一样，测试有时过、有时不过 |
| `safeJoin` 用 `target.startsWith(base)` 判断 | `/srv/uploads-evil` 也以 `/srv/uploads` 开头，会被放行 |
| `safeJoin` 用 `join` 代替 `resolve` | `join("/srv/uploads", "/etc/passwd")` 的结果是 `/srv/uploads/etc/passwd`，看起来安全，但这只是巧合，`resolve` 才是真正按文件系统规则计算出来的路径 |
| `readJsonOrDefault` 用一个 `try` 包住 `readFile` 和 `JSON.parse`，`catch` 里统一返回 fallback | JSON 格式错误也被吞掉了，测试“不吞掉 JSON 格式错误”会失败。配置文件写坏了却悄悄用默认值，线上排查会非常痛苦 |
| `writeFileAtomic` 先 `writeFile(file)` 再做别的 | 这就不是原子写了：进程在写到一半时崩溃，就会留下一个残缺的文件 |
| 临时文件名用固定的 `file + ".tmp"` | 两个请求同时写同一个文件时，会互相覆盖对方的临时文件 |

## 讲解

- **`relative` 判断法**：先算出 `relative(root, target)`。如果结果以 `..` 开头，说明 target 在 root 外面；如果结果是绝对路径（Windows 上跨盘符时会出现），也说明在外面。这是 Node 社区里最稳妥的写法。
- **为什么 rename 是原子的**：在同一个文件系统内，`rename` 只是修改目录项，操作系统保证其他进程要么看到旧文件，要么看到新文件，不会看到写了一半的文件。所以临时文件必须和目标文件放在**同一个目录**下：跨文件系统的 rename 会退化成“复制再删除”，就不是原子的了。
- **错误码**：Node 的系统错误都带 `code` 属性。判断错误要看 `err.code === "ENOENT"`，不要去匹配 `err.message`，因为错误信息的文字可能随 Node 版本变化。
- **还可以怎么写**：Node 20 之后，`readdir(dir, { recursive: true })` 可以直接递归列出所有文件，不用自己写递归。不过手写一遍能帮你理解目录遍历，面试时也可能被要求手写。
