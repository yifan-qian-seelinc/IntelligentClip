/**
 * 递归列出 dir 下所有扩展名为 ext（如 ".md"）的文件。
 * 返回相对 dir 的路径，按字母排序，路径分隔符用 "/"。
 * 提示：readdir 的 withFileTypes 选项可以区分文件和目录。
 */
export async function listFilesRecursive(dir: string, ext: string): Promise<string[]> {
  throw new Error("TODO")
}

/**
 * 把用户传入的相对路径拼到 base 下，返回绝对路径。
 * 如果结果跑出了 base 目录（比如 "../../etc/passwd"），抛出 Error。
 * 这是后端处理文件上传/下载时防"路径穿越"攻击的常见写法。
 * 注意 "/srv/uploads-evil" 并不在 "/srv/uploads" 里面。
 */
export function safeJoin(base: string, userPath: string): string {
  throw new Error("TODO")
}

/**
 * 读取 JSON 文件。文件不存在时返回 fallback；
 * 其他错误（比如 JSON 格式错误、没有权限）要继续抛出，不能吞掉。
 * 提示：文件不存在的错误码是 "ENOENT"。
 */
export async function readJsonOrDefault<T>(file: string, fallback: T): Promise<T> {
  throw new Error("TODO")
}

/**
 * "原子写"：先写到同目录的临时文件，再 rename 成目标文件，
 * 这样进程中途崩溃也不会留下写了一半的文件。目标目录不存在时要先创建。
 */
export async function writeFileAtomic(file: string, content: string): Promise<void> {
  throw new Error("TODO")
}
