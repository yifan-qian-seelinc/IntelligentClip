// 检查标准答案：把练习册复制到临时目录，用 answers/ 覆盖对应文件，再运行各章的测试。
//
//   pnpm verify:answers              检查全部章节，期望所有测试都通过
//   pnpm verify:answers ch01 ch05    只检查指定章节
//   pnpm verify:answers --stubs      不覆盖答案，直接跑原样的练习册，期望测试几乎全部失败
//
// 第 3 章的 Prisma 里程碑和第 4 章需要数据库，脚本会在内存里启动 PGlite，不需要 Docker。
// 第 6 章检查的是整个仓库，所以脚本会用 answers/ch06-job-ready/repo-example 拼出一个示例仓库来检查。
import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { cp, mkdir, mkdtemp, readFile, rm, symlink } from "node:fs/promises"
import { createServer } from "node:net"
import { join } from "node:path"
import { PGlite } from "@electric-sql/pglite"
import { PGLiteSocketServer } from "@electric-sql/pglite-socket"

const playground = join(import.meta.dirname, "..")
const repo = join(playground, "..")
const answers = join(playground, "answers")
const exercises = join(playground, "exercises")

const args = process.argv.slice(2)
const stubs = args.includes("--stubs")
const only = args.filter((a) => !a.startsWith("--"))
const wanted = (ch) => only.length === 0 || only.includes(ch)

const IGNORED = /[\\/](node_modules|generated|\.pglite-data|dist|coverage|\.env)([\\/]|$)/
const copy = (from, to) => cp(from, to, { recursive: true, filter: (src) => !IGNORED.test(src) })
const overlay = async (from, to) => {
  if (stubs || !existsSync(from)) return
  await cp(from, to, {
    recursive: true,
    filter: (src) => !src.endsWith("ANSWER.md") && !/[\\/](clip-changes|repo-example)([\\/]|$)/.test(src)
  })
}

function run(cmd, cmdArgs, { cwd, env = {}, quiet = false } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, {
      cwd,
      env: { ...process.env, ...env },
      stdio: quiet ? "ignore" : "inherit"
    })
    child.on("close", (code) => resolve(code ?? 1))
  })
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer()
    srv.once("error", reject)
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address()
      srv.close(() => resolve(port))
    })
  })
}

async function withDatabase(fn) {
  const db = await PGlite.create()
  const port = await freePort()
  const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port, maxConnections: 20 })
  await server.start()
  try {
    return await fn(`postgresql://postgres:postgres@127.0.0.1:${port}/postgres`)
  } finally {
    await server.stop()
    await db.close()
  }
}

/** 运行 vitest 并返回通过和失败的数量。 */
async function vitest(cwd, vitestArgs, env = {}) {
  const report = join(cwd, `.vitest-report-${Date.now()}.json`)
  await run(join(cwd, "node_modules/.bin/vitest"), ["run", ...vitestArgs, "--reporter=dot", "--reporter=json", `--outputFile.json=${report}`], { cwd, env })
  try {
    const json = JSON.parse(await readFile(report, "utf8"))
    return { passed: json.numPassedTests, failed: json.numFailedTests + json.numPendingTests, total: json.numTotalTests }
  } catch {
    return { passed: 0, failed: 0, total: 0, crashed: true }
  }
}

await mkdir(join(playground, ".verify"), { recursive: true })
const work = await mkdtemp(join(playground, ".verify", "run-"))
const results = []

async function preparePlayground(dir) {
  await mkdir(dir, { recursive: true })
  for (const f of ["package.json", "tsconfig.json", "prisma.config.ts"]) await cp(join(playground, f), join(dir, f))
  await copy(exercises, join(dir, "exercises"))
  await symlink(join(playground, "node_modules"), join(dir, "node_modules"))
}

async function prepareProject(src, dir, answerDir) {
  await copy(src, dir)
  await overlay(answerDir, dir)
  await symlink(join(src, "node_modules"), join(dir, "node_modules"))
}

try {
  const pg = join(work, "playground")
  await preparePlayground(pg)
  for (const ch of ["ch01-node-core", "ch02-http-express", "ch03-sql-prisma"]) {
    await overlay(join(answers, ch), join(pg, "exercises", ch))
  }

  if (wanted("ch01")) results.push(["第 1 章", await vitest(pg, ["exercises/ch01-node-core"])])
  if (wanted("ch02")) results.push(["第 2 章", await vitest(pg, ["exercises/ch02-http-express"])])
  if (wanted("ch03")) {
    results.push(["第 3 章 SQL", await vitest(pg, ["exercises/ch03-sql-prisma/01-sql"])])
    await withDatabase(async (url) => {
      const prisma = join(pg, "node_modules/.bin/prisma")
      await run(prisma, ["generate"], { cwd: pg, quiet: true })
      await run(prisma, ["migrate", "deploy"], { cwd: pg, env: { DATABASE_URL: url }, quiet: true })
      results.push(["第 3 章 Prisma", await vitest(pg, ["exercises/ch03-sql-prisma/02-prisma-todo"], { DATABASE_URL: url })])
    })
  }

  if (wanted("ch04")) {
    const dir = join(work, "ch04-nestjs")
    await prepareProject(join(exercises, "ch04-nestjs"), dir, join(answers, "ch04-nestjs"))
    await withDatabase(async (url) => {
      const prisma = join(dir, "node_modules/.bin/prisma")
      await run(prisma, ["generate"], { cwd: dir, quiet: true })
      await run(prisma, ["migrate", "deploy"], { cwd: dir, env: { DATABASE_URL: url }, quiet: true })
      results.push(["第 4 章单元测试", await vitest(dir, [])])
      results.push(["第 4 章 e2e", await vitest(dir, ["--config", "vitest.config.e2e.ts"], { DATABASE_URL: url })])
    })
  }

  if (wanted("ch05")) {
    const dir = join(work, "server")
    await prepareProject(join(repo, "server"), dir, join(answers, "ch05-server"))
    await run(join(dir, "node_modules/.bin/prisma"), ["generate"], { cwd: dir, quiet: true })
    results.push(["第 5 章单元测试", await vitest(dir, [])])
    results.push(["第 5 章 e2e", await vitest(dir, ["--config", "vitest.config.e2e.ts"])])
  }

  if (wanted("ch06")) {
    // 示例仓库：根目录 README、CI、server 的部署文件和单元测试、去掉密钥后的插件代码
    const sample = join(work, "repo")
    const samplePg = join(sample, "playground")
    await mkdir(join(sample, "clip/src"), { recursive: true })
    await mkdir(join(sample, "server/src"), { recursive: true })
    await preparePlayground(samplePg)
    if (!stubs) {
      await overlay(join(answers, "ch06-job-ready"), join(samplePg, "exercises/ch06-job-ready"))
      await cp(join(answers, "ch06-job-ready/repo-example"), sample, { recursive: true })
      await cp(join(answers, "ch05-server/src"), join(sample, "server/src"), { recursive: true })
      await cp(join(answers, "ch05-server/clip-changes"), join(sample, "clip/src"), { recursive: true })
    }
    await run("git", ["init", "-q"], { cwd: sample })
    await run("git", ["add", "-A"], { cwd: sample })
    await run("git", ["-c", "user.name=verify", "-c", "user.email=verify@example.com", "commit", "-qm", "sample"], { cwd: sample, quiet: true })
    results.push(["第 6 章", await vitest(samplePg, ["exercises/ch06-job-ready"])])
  }
} finally {
  await rm(work, { recursive: true, force: true })
}

console.log(`\n${stubs ? "原样练习册" : "标准答案"}的测试结果：`)
let ok = true
for (const [name, r] of results) {
  console.log(`  ${name}：通过 ${r.passed} / ${r.total}${r.crashed ? "（没有生成测试报告）" : ""}`)
  if (r.crashed || r.total === 0) ok = false
  if (!stubs && r.failed > 0) ok = false
}
if (stubs) console.log("\n原样的练习册里，除了不依赖你代码的少数测试，其他都应该失败。")
process.exitCode = ok ? 0 : 1
