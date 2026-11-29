/**
 * ⚠️ 非源码 / 不参与打包 —— 全局样式命名守卫（`pnpm check:css`）。
 *
 * 背景：2026-11-27 的真机事故 —— `src/styles/index.css` 是**全局**样式表（不是 scoped），
 * 里面用了 `.slot` / `.doc-row` / `.set-*` 这类通用类名；而 iTab modules、思桌等插件恰好
 * 也用同名类，于是插件一启用就把别人的界面一起重绘了。
 *
 * 规则：全局样式表里「第一个复合选择器」的类名必须 `desk-` 开头。
 * 历史遗留的裸类名放在 LEGACY 白名单里 —— **只能减不能增**，新增一个就失败。
 * 状态类（`.is-*`）与思源自有类（`body--dark` / `.dark` / `.layout-tab-container` / `.protyle-*`）
 * 是例外，写在 EXTERNAL 里。
 */
import fs from 'node:fs'
import path from 'node:path'

const CSS = path.resolve(process.cwd(), 'src/styles/index.css')

/** 历史遗留：短期保留，改样式时顺手迁到 desk- 前缀，并从这张表里删掉 */
const LEGACY = new Set([
  'cd-cat-chip', 'cd-chip', 'cd-nav-btn', 'chip', 'chips', 'db-block', 'doc-list',
  'frame', 'gb', 'gb-text', 'gs-arrow', 'gs-knob', 'gs-trigger', 'gs-value', 'gs-wrap',
  'lib-row', 'mm-row', 'mm-scroll', 'qp-item', 'rc-cell', 'sc-col', 'seg', 'seg-item',
  'source', 'tools', 'wx-hit', 'wx-hits', 'wx-loc', 'wx-loc-pick',
])

/** 不归我们管的类：思源自己的容器/主题状态，或通用状态类名约定 */
const EXTERNAL = new Set(['body--dark', 'dark', 'layout-tab-container', 'protyle-hint', 'is-active', 'is-selected', 'is-wide', 'on-photo'])

const css = fs.readFileSync(CSS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const firstClasses = new Set()
for (const rule of css.matchAll(/(^|\})\s*([^{}@;]+?)\s*\{/g)) {
  for (const one of rule[2].split(',')) {
    const first = one.trim().split(/[\s>+~]/)[0]
    const m = first.match(/^\.([A-Za-z][\w-]*)/)
    if (m) firstClasses.add(m[1])
  }
}

const violations = [...firstClasses]
  .filter((name) => !name.startsWith('desk-') && !LEGACY.has(name) && !EXTERNAL.has(name))
  .sort()

const legacyInUse = [...firstClasses].filter((name) => LEGACY.has(name)).sort()
const staleLegacy = [...LEGACY].filter((name) => !firstClasses.has(name)).sort()

console.log(JSON.stringify({
  首层类名总数: firstClasses.size,
  新增未加前缀: violations,
  遗留未加前缀: legacyInUse,
  白名单已失效可删除: staleLegacy,
}, null, 2))

/* ══ 卡片样式收缩（ratchet）════════════════════════════════
 * 卡片样式里禁止两件事：颜色字面量、直接引用旧令牌 --dg-*。
 * 存量记在 style-baseline.json（每个文件一组计数），**只能减不能增**；
 * 需要重新取基线时跑 `node tools/verify/check-css.mjs --write-baseline`。
 */
const CARD_STYLE_FILES = []
const walkCards = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) walkCards(p)
    else if (/\.(vue|css)$/.test(entry.name)) CARD_STYLE_FILES.push(p)
  }
}
walkCards(path.join(process.cwd(), 'src/cards'))

/* 卡片样式文件名必须能对应到组件/卡片（`<Component>.css` 或 `<Card>.css`），
   不允许再出现 `styles.css` 这种"不知道属于谁"的通用名 */
const vagueStyleFiles = CARD_STYLE_FILES
  .filter((f) => f.endsWith('.css') && /(^|[\\/])styles\.css$/.test(f))
  .map((f) => path.relative(process.cwd(), f).replace(/\\/g, '/'))

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(/
const DEEP_TOKEN = /--dg-[\w-]+/
const counts = {}
for (const file of CARD_STYLE_FILES) {
  const body = fs.readFileSync(file, 'utf8')
  const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
  counts[rel] = {
    colors: body.split('\n').filter((line) => !line.includes('css-literal-ok')).filter((line) => COLOR_LITERAL.test(line)).length,
    deepTokens: body.split('\n').filter((line) => !line.includes('css-literal-ok')).filter((line) => DEEP_TOKEN.test(line)).length,
  }
}
const baselinePath = path.join(process.cwd(), 'tools/verify/style-baseline.json')
const writeBaseline = process.argv.includes('--write-baseline')
if (writeBaseline) {
  fs.writeFileSync(baselinePath, `${JSON.stringify(counts, null, 2)}\n`)
  console.log(`\n已写入样式基线：${Object.keys(counts).length} 个文件`)
}
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')) : {}
const regressions = []
const improvements = []
for (const [file, now] of Object.entries(counts)) {
  const before = baseline[file] ?? { colors: 0, deepTokens: 0 }
  if (now.colors > before.colors) regressions.push(`${file} 颜色字面量 ${before.colors} → ${now.colors}`)
  if (now.deepTokens > before.deepTokens) regressions.push(`${file} 直接引用 --dg-* ${before.deepTokens} → ${now.deepTokens}`)
  if (now.colors < before.colors || now.deepTokens < before.deepTokens) {
    improvements.push(`${file} ${before.colors}/${before.deepTokens} → ${now.colors}/${now.deepTokens}`)
  }
}
const totals = Object.values(counts).reduce((acc, c) => ({ colors: acc.colors + c.colors, tokens: acc.tokens + c.deepTokens }), { colors: 0, tokens: 0 })

/* ══ 卡片类名必须带前缀（含连字符）════════════════════════
 * scoped 时代可以写 `.row` / `.num`，外置后这类短名很容易与别处撞车；
 * 规则：卡片 CSS 的顶层选择器，第一个类是 `xxx-yyy` 形式（或 is-* / desk-*）。
 */
const badNames = []
for (const file of CARD_STYLE_FILES) {
  const body = fs.readFileSync(file, 'utf8')
  const rel = path.relative(process.cwd(), file).replace(/\\/g, '/')
  /* 只取顶层规则的选择器：忽略 @keyframes 内部与嵌套规则 */
  const stripped = body.replace(/:is\(\[data-card="[^"]*"\](\[data-view="[^"]*"\])?\)\s*/g, '')
  for (const m of stripped.matchAll(/^([^@\s/][^{}]*)\{/gm)) {
    for (const sel of m[1].split(',')) {
      const first = sel.trim().split(/[\s>+~]/)[0]
      if (!first.startsWith('.')) continue
      const name = first.slice(1).split(/[.:\s]/)[0]
      if (!name || name.startsWith('is-') || name.startsWith('desk-')) continue
      if (!name.includes('-')) badNames.push(`${rel}  .${name}`)
    }
  }
}

console.log(JSON.stringify({
  卡片样式文件: Object.keys(counts).length,
  颜色字面量合计: totals.colors,
  直接引用dg令牌合计: totals.tokens,
  超出基线: regressions,
  可下调基线: improvements.slice(0, 10),
  未加前缀的类名: [...new Set(badNames)],
  通用样式文件名: vagueStyleFiles,
}, null, 2))

if (regressions.length) {
  console.error('\n卡片样式守卫未通过：新增了颜色字面量或旧令牌引用（卡片样式只允许 --c-* 令牌）')
  process.exit(1)
}
if (vagueStyleFiles.length) {
  console.error("\n卡片样式文件名不规范：请改成 <Component>.css（不要用 styles.css）")
  process.exit(1)
}
if (badNames.length) {
  console.error('\n卡片类名守卫未通过：卡片 CSS 的类名必须带本卡前缀（如 qn- / wx- / cal-）')
  process.exit(1)
}
if (improvements.length) console.log(`\n提示：${improvements.length} 个文件的计数低于基线，可跑 --write-baseline 收紧`)
if (violations.length) {
  console.error('\n全局样式命名守卫未通过：新类名必须以 desk- 开头（避免与其它插件/思源自带类重名）')
  process.exit(1)
}
if (staleLegacy.length) {
  console.log(`\n提示：白名单里有 ${staleLegacy.length} 个已不存在的类名，可以删掉：${staleLegacy.join(', ')}`)
}
console.log(`OK 全局样式命名收敛：${firstClasses.size} 个首层类名；卡片样式 颜色字面量 ${totals.colors} / 旧令牌 ${totals.tokens}（未超基线）`)
