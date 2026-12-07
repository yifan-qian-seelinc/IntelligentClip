import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"

export function getDirname(metaUrl: string): string {
  return dirname(fileURLToPath(metaUrl))
}

const require = createRequire(import.meta.url)

export function loadLegacyConfig(): { name: string; version: number } {
  return require("./legacy-config.cjs")
}

export async function isEsmPackage(packageJsonPath: string): Promise<boolean> {
  const pkg = JSON.parse(await readFile(packageJsonPath, "utf8")) as { type?: string }
  return pkg.type === "module"
}
