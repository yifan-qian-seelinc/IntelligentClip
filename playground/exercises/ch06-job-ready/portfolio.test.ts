import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { describe, expect, it } from "vitest"

const repo = join(import.meta.dirname, "../../..")
const read = (p: string) => readFileSync(join(repo, p), "utf8")
const exists = (p: string) => existsSync(join(repo, p))

function walk(dir: string, filter: (f: string) => boolean): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    if (name === "node_modules" || name === "generated") return []
    if (statSync(full).isDirectory()) return walk(full, filter)
    return filter(full) ? [full] : []
  })
}

/** 按 "## " 标题把 Markdown 切成小节，统计每节里你自己写的字数（不算标题、引用和注释）。 */
function sections(md: string) {
  const result = new Map<string, string>()
  const withoutComments = md.replace(/<!--[\s\S]*?-->/g, "")
  for (const part of withoutComments.split(/^## /m).slice(1)) {
    const [title, ...lines] = part.split("\n")
    const own = lines
      .filter((l) => !l.startsWith(">") && !l.startsWith("#"))
      .join("\n")
      .replace(/\s+/g, "")
    result.set(title.trim(), own)
  }
  return result
}

describe("第 20 周：测试和安全收尾", () => {
  it("插件代码里不再有任何密钥相关的东西", () => {
    const files = walk(join(repo, "clip/src"), (f) => /\.(ts|tsx)$/.test(f))
    expect(files.length).toBeGreaterThan(0)
    const offenders = files.flatMap((f) => {
      const text = readFileSync(f, "utf8")
      return ["dangerouslyAllowBrowser", "openAIKey", "appSecret"]
        .filter((word) => text.includes(word))
        .map((word) => `${relative(repo, f)} 里还有 ${word}`)
    })
    expect(offenders).toEqual([])
  })

  it("server 配置了覆盖率门槛（lines 至少 70%）", () => {
    const config = read("server/vitest.config.ts")
    expect(config, "在 vitest.config.ts 的 test.coverage.thresholds 里设置门槛").toMatch(
      /thresholds/
    )
    const lines = Number(config.match(/lines:\s*(\d+)/)?.[1] ?? 0)
    expect(lines).toBeGreaterThanOrEqual(70)
  })

  it("server 至少有 3 个自己写的单元测试文件", () => {
    const specs = walk(join(repo, "server/src"), (f) => f.endsWith(".spec.ts")).filter(
      (f) => !f.endsWith("app.controller.spec.ts")
    )
    expect(specs.length).toBeGreaterThanOrEqual(3)
  })

  it("仓库里没有提交 .env、node_modules 或 pnpm 缓存", () => {
    const tracked = execFileSync("git", ["ls-files"], { cwd: repo, encoding: "utf8" })
      .split("\n")
      .filter(Boolean)
    const bad = tracked.filter(
      (f) =>
        /(^|\/)\.env$/.test(f) ||
        /(^|\/)\.env\.(?!example$)/.test(f) ||
        f.includes("node_modules/") ||
        f.startsWith(".pnpm-store/")
    )
    expect(bad).toEqual([])
  })
})

describe("第 19-21 周：部署和文档", () => {
  it("server/Dockerfile 是多阶段构建，并且不用 root 运行", () => {
    expect(exists("server/Dockerfile")).toBe(true)
    const dockerfile = read("server/Dockerfile")
    expect(dockerfile.match(/^FROM /gm)?.length ?? 0).toBeGreaterThanOrEqual(2)
    expect(dockerfile).toMatch(/^USER (?!root)\S+/m)
  })

  it("docker-compose.yml 里有 server 服务", () => {
    expect(read("server/docker-compose.yml")).toMatch(/^ {2}server:/m)
  })

  it("仓库根目录有 GitHub Actions，会跑 server 的 e2e 测试", () => {
    const dir = join(repo, ".github/workflows")
    const workflows = walk(dir, (f) => /\.ya?ml$/.test(f)).map((f) => readFileSync(f, "utf8"))
    expect(workflows.some((w) => w.includes("test:e2e"))).toBe(true)
  })

  it("根目录 README 讲清楚了架构、怎么跑起来、设计决策", () => {
    const readme = read("README.md")
    const headings = readme.match(/^#{2,3} .+$/gm) ?? []
    for (const keyword of ["架构", "快速开始", "设计决策"]) {
      expect(
        headings.some((h) => h.includes(keyword)),
        `缺少包含「${keyword}」的标题`
      ).toBe(true)
    }
    expect(readme, "用 Mermaid 画一张架构图").toContain("```mermaid")
    expect(readme).toContain("server/")
    expect(readme, "写上 Swagger 文档的地址").toContain("/docs")
  })
})

describe("第 22 周：面试准备和简历", () => {
  it("每个面试专题都用自己的话写了答案（每节至少 150 字）", () => {
    const notes = sections(read("playground/exercises/ch06-job-ready/interview-notes.md"))
    expect(notes.size).toBeGreaterThanOrEqual(8)
    const short = [...notes].filter(([, text]) => text.length < 150).map(([title]) => title)
    expect(short, "这些专题还没写完").toEqual([])
  })

  it("简历的项目经历至少 3 条，每条都有可以量化的结果", () => {
    const resume = sections(read("playground/exercises/ch06-job-ready/resume.md"))
    const raw = read("playground/exercises/ch06-job-ready/resume.md").replace(/<!--[\s\S]*?-->/g, "")
    const project = raw.split(/^## /m).find((p) => p.startsWith("项目经历")) ?? ""
    const bullets = project
      .split("\n")
      .filter((l) => /^\s*[-*] /.test(l))
      .map((l) => l.replace(/^\s*[-*] /, "").trim())
      .filter((l) => !l.includes("（在这里写"))
    expect(resume.has("项目经历")).toBe(true)
    expect(bullets.length).toBeGreaterThanOrEqual(3)
    for (const b of bullets) {
      expect(b.length, `这条太短了：${b}`).toBeGreaterThanOrEqual(30)
      expect(b, `这条没有数字，结果要量化：${b}`).toMatch(/\d/)
    }
  })
})
