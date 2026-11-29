/**
 * ⚠️ 非源码 / 不参与打包 —— 性能与稳定守卫（`pnpm check:perf`）
 *
 * 规则（CARD-SYSTEM.md §7）：
 *   1. 卡片里不许自己 `new ResizeObserver / IntersectionObserver / MutationObserver`
 *      —— 用 `ui/observe`（全插件一个实例）；
 *   2. 卡片里用 `setInterval` 必须同时有 `clearInterval`（有开有关，卸载即停）；
 *   3. 卡片里不许直接 `new Protyle` —— 走 `ui/DocPane` / `ui/protyle`（可门控、可销毁）；
 *   4. 卡片里不许 `addEventListener("scroll"|"resize")` —— 可见性由桌面统一计算。
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const CARDS = path.join(ROOT, 'src/cards')

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name)
  return e.isDirectory() ? walk(p) : [p]
})

const FILES = walk(CARDS).filter((f) => /\.(ts|vue)$/.test(f))

const RULES = [
  { id: 'observer', re: /new\s+ResizeObserver|new\s+IntersectionObserver|new\s+MutationObserver/, hint: '用 ui/observe 的共享观察者' },
  { id: 'protyle', re: /new\s+Protyle\b/, hint: '走 ui/DocPane / ui/protyle（可门控、可销毁）' },
  { id: 'listener', re: /addEventListener\(\s*["'](scroll|resize)["']/, hint: '可见性由桌面统一计算（ui/visible）' },
]

const violations = []
for (const file of FILES) {
  const body = fs.readFileSync(file, 'utf8')
  const lines = body.split('\n')
  lines.forEach((line, i) => {
    const trimmed = line.trim()
    if (trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*')) return
    for (const rule of RULES) {
      if (rule.re.test(line)) violations.push(`${path.relative(ROOT, file).replace(/\\/g, '/')}:${i + 1}  [${rule.id}] ${trimmed.slice(0, 90)}  → ${rule.hint}`)
    }
  })
  /* setInterval 必须配 clearInterval（有开有关） */
  if (/\bsetInterval\s*\(/.test(body) && !/\bclearInterval\s*\(/.test(body)) {
    violations.push(`${path.relative(ROOT, file).replace(/\\/g, '/')}  [interval] 用了 setInterval 却没有 clearInterval  → 卸载时必须清理`)
  }
}

console.log(JSON.stringify({
  检查文件数: FILES.length,
  违规: violations,
}, null, 2))

if (violations.length) {
  console.error('\n性能守卫未通过：卡片里出现了禁止的观察者 / 裸 Protyle / 未清理的定时器 / scroll 监听')
  process.exit(1)
}
console.log('OK 卡片性能约束：观察者共享、Protyle 走 DocPane、定时器有开有关、无 scroll/resize 监听')
