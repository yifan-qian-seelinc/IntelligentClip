/**
 * ESM 里没有 __dirname。给定 import.meta.url，返回该文件所在目录的绝对路径。
 * 例：getDirname("file:///a/b/c.ts") === "/a/b"
 * 提示：node:url 和 node:path 各有一个函数能帮上忙。
 */
export function getDirname(metaUrl: string): string {
  throw new Error("TODO")
}

/**
 * 在 ESM 里加载同目录下的 CommonJS 文件 legacy-config.cjs，返回它导出的对象。
 * 提示：node:module 里有个函数能在 ESM 中造出一个 require。
 */
export function loadLegacyConfig(): { name: string; version: number } {
  throw new Error("TODO")
}

/**
 * 读取给定路径的 package.json，判断它是不是 ESM 包（"type": "module"）。
 */
export async function isEsmPackage(packageJsonPath: string): Promise<boolean> {
  throw new Error("TODO")
}
