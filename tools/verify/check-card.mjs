/**
 * ⚠️ 非源码 / 不参与打包 —— 卡片契约守卫（`pnpm check:card`）。
 *
 * 阶段 1 只做"定义与登记"层面的事，全部静态完成、零运行期成本：
 *   1. `registry.ts` 里每个 `card({...})` 必填 `id` / `kind` / `skeleton`，枚举值合法，id 唯一；
 *   2. 每个 `card()` 的 component 必须落在 `src/cards/<dir>/` 里，且每个目录都得有登记（不多不少）；
 *   3. `card.<id>.name` / `.desc` 在中英词条里都存在且非空；
 *   4. README 中英卡片表各有一行（用词条里的名字匹配）；
 *   5. 声明了 `states` 的卡片，模板里应出现对应 `data-state="…"`（阶段 1 只提示，阶段 2 起升级为失败）。
 */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const ROOT = process.cwd()
const REGISTRY = path.join(ROOT, 'src/core/registry.ts')
const CARDS_DIR = path.join(ROOT, 'src/cards')

const KIND = new Set(['list', 'task', 'stat', 'chart', 'calendar', 'note', 'media', 'utility', 'embed', 'custom'])
const SKELETON = new Set(['collection', 'metrics', 'editorial', 'visual', 'control', 'document'])
const SCOPE = new Set(['full', 'chrome', 'native'])
const PLACEMENT = new Set(['desk', 'embed', 'preview'])
const STATE = new Set(['empty', 'loading', 'error'])

const text = fs.readFileSync(REGISTRY, 'utf8')
const sf = ts.createSourceFile('registry.ts', text, ts.ScriptTarget.Latest, true)

/* ── 0. 读外壳表：骨架 → { frame, content }，用于校验已废弃的 surface 是否与派生结果一致 ── */
const shellFile = ts.createSourceFile('shell.ts', fs.readFileSync(path.join(ROOT, 'src/ui/shell.ts'), 'utf8'), ts.ScriptTarget.Latest, true)
const shells = new Map()
for (const stmt of shellFile.statements) {
  if (!ts.isVariableStatement(stmt)) continue
  for (const decl of stmt.declarationList.declarations) {
    if (!ts.isIdentifier(decl.name) || decl.name.text !== 'SHELLS' || !decl.initializer || !ts.isObjectLiteralExpression(decl.initializer)) continue
    for (const prop of decl.initializer.properties) {
      if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name) || !ts.isObjectLiteralExpression(prop.initializer)) continue
      const shell = {}
      for (const field of prop.initializer.properties) {
        if (ts.isPropertyAssignment(field) && ts.isIdentifier(field.name) && ts.isStringLiteral(field.initializer)) {
          shell[field.name.text] = field.initializer.text
        }
      }
      shells.set(prop.name.text, shell)
    }
  }
}

/* ── 1. 读 imports：本地名 → 模块路径 ── */
const imports = new Map()
for (const stmt of sf.statements) {
  if (!ts.isImportDeclaration(stmt) || !stmt.importClause) continue
  const module = stmt.moduleSpecifier.text
  const clause = stmt.importClause
  if (clause.name) imports.set(clause.name.text, module)
  const named = clause.namedBindings
  if (named && ts.isNamedImports(named)) {
    for (const el of named.elements) imports.set(el.name.text, module)
  }
}

/* ── 2. 读 card({...}) 定义 ── */
const literal = (node) => {
  if (!node) return undefined
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
  return undefined
}
const arrayOf = (node) => {
  if (!node || !ts.isArrayLiteralExpression(node)) return undefined
  return node.elements.map((el) => literal(el)).filter((v) => typeof v === 'string')
}

const specs = []
const visit = (node) => {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'card') {
    const arg = node.arguments[0]
    if (arg && ts.isObjectLiteralExpression(arg)) {
      const entry = { line: sf.getLineAndCharacterOfPosition(node.getStart()).line + 1 }
      for (const prop of arg.properties) {
        if (!ts.isPropertyAssignment(prop) || !ts.isIdentifier(prop.name)) continue
        const key = prop.name.text
        const init = prop.initializer
        entry[key] = ts.isIdentifier(init)
          ? init.text
          : /^(states|placements)$/.test(key)
            ? arrayOf(init)
            : literal(init)
        if (entry[key] === undefined) entry[`${key}Raw`] = init.getText()
      }
      specs.push(entry)
    }
  }
  ts.forEachChild(node, visit)
}
visit(sf)

/* ── 3. 目录与登记的一致性 ── */
const dirs = fs.readdirSync(CARDS_DIR, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
const cardDirs = new Set()
for (const spec of specs) {
  const module = imports.get(spec.component)
  if (!module || !module.startsWith('@/cards/')) continue
  cardDirs.add(module.split('/')[2])
}

const problems = []
const seen = new Set()
for (const spec of specs) {
  const where = `registry.ts:${spec.line}  ${spec.id ?? '(缺 id)'}`
  if (!spec.id) problems.push(`${where} 缺少 id`)
  else if (seen.has(spec.id)) problems.push(`${where} id 重复`)
  seen.add(spec.id)

  if (!spec.id || !/^[a-z][a-z0-9-]*$/.test(spec.id)) problems.push(`${where} id 必须是小写字母/数字/连字符`)
  if (!KIND.has(spec.kind)) problems.push(`${where} kind 非法：${spec.kindRaw ?? spec.kind ?? '(缺)'}`)
  if (!SKELETON.has(spec.skeleton)) problems.push(`${where} skeleton 非法：${spec.skeletonRaw ?? spec.skeleton ?? '(缺)'}`)
  if (spec.scope !== undefined && !SCOPE.has(spec.scope)) problems.push(`${where} scope 非法：${spec.scopeRaw ?? spec.scope}`)
  for (const p of spec.placements ?? []) if (!PLACEMENT.has(p)) problems.push(`${where} placement 非法：${p}`)
  for (const s of spec.states ?? []) if (!STATE.has(s)) problems.push(`${where} state 非法：${s}`)
  if (!spec.component) problems.push(`${where} 缺少 component`)
  else if (!imports.get(spec.component)?.startsWith('@/cards/')) problems.push(`${where} component 必须来自 src/cards/`)
}

for (const dir of dirs) {
  if (!cardDirs.has(dir)) problems.push(`src/cards/${dir} 没有在 registry.ts 登记`)
}
for (const dir of cardDirs) {
  if (!dirs.includes(dir)) problems.push(`registry.ts 引用了不存在的目录 src/cards/${dir}`)
}

/* ── 4. 词条 ── */
const zh = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/zh_CN.json'), 'utf8'))
const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/i18n/en_US.json'), 'utf8'))
const missingI18n = []
for (const spec of specs) {
  for (const suffix of ['name', 'desc']) {
    const key = `card.${spec.id}.${suffix}`
    for (const [lang, dict] of [['zh_CN', zh], ['en_US', en]]) {
      if (!String(dict[key] ?? '').trim()) missingI18n.push(`${lang} 缺 ${key}`)
    }
  }
}

/* ── 5. README 卡片表 ── */
/* 说明文档里"有没有这张卡"的第一处落点：卡片表的一行，或者一个同名小节标题 */
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const documented = (readme, name) =>
  readme.includes(`| ${name} |`) ||
  new RegExp(`^#{2,4}\\s+${escapeRe(name)}\\s*$`, 'm').test(readme)
const readmeEn = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')
const readmeZh = fs.readFileSync(path.join(ROOT, 'README.zh-CN.md'), 'utf8')
const missingReadme = []
for (const spec of specs) {
  const nameEn = en[`card.${spec.id}.name`]
  const nameZh = zh[`card.${spec.id}.name`]
  if (nameEn && !documented(readmeEn, nameEn)) missingReadme.push(`README.md 缺「${nameEn}」一行`)
  if (nameZh && !documented(readmeZh, nameZh)) missingReadme.push(`README.zh-CN.md 缺「${nameZh}」一行`)
}

/* ── 6. 状态实现（阶段 2 起为失败项） ── *//** 状态标记既可以是字面量 `data-state="empty"`，也可以是绑定 `:data-state="err ? 'error' : 'loading'"` */
const hasState = (body, state) => {
  if (body.includes(`data-state="${state}"`)) return true
  for (const m of body.matchAll(/:data-state="([^"]*)"/g)) {
    if (m[1].includes(`'${state}'`) || m[1].includes(`"${state}"`)) return true
  }
  return false
}
const stateWarnings = []
for (const spec of specs) {
  const states = spec.states ?? []
  if (!states.length) continue
  const dir = dirs.find((d) => cardDirs.has(d) && imports.get(spec.component)?.startsWith(`@/cards/${d}/`))
  if (!dir) continue
  const files = fs.readdirSync(path.join(CARDS_DIR, dir)).filter((f) => f.endsWith('.vue'))
  const body = files.map((f) => fs.readFileSync(path.join(CARDS_DIR, dir, f), 'utf8')).join('\n')
  const missing = states.filter((s) => !hasState(body, s))
  if (missing.length) stateWarnings.push(`${spec.id} 声明了 ${missing.join(' / ')}，但模板里没有对应的 data-state 分支`)
}

/* ── 7. 外置样式的作用域必须等于卡片 id（目录名可能与 id 不同，例如 quickpick → quickopen） ── */
const scopeProblems = []
const dirToId = new Map()
for (const spec of specs) {
  const dir = dirs.find((d) => imports.get(spec.component)?.startsWith(`@/cards/${d}/`))
  if (dir) dirToId.set(dir, spec.id)
}
for (const dir of dirs) {
  const id = dirToId.get(dir)
  if (!id) continue
  const dirPath = path.join(CARDS_DIR, dir)
  for (const file of fs.readdirSync(dirPath).filter((f) => f.endsWith('.css'))) {
    const body = fs.readFileSync(path.join(dirPath, file), 'utf8')
    for (const m of body.matchAll(/data-card="([^"]*)"/g)) {
      if (m[1] !== id) scopeProblems.push(`${dir}/${file} 作用域 data-card="${m[1]}"，应为 "${id}"`)
    }
  }
}

const report = {
  卡片数: specs.length,
  目录数: dirs.length,
  定义问题: problems,
  词条缺失: missingI18n,
  README缺行: missingReadme,
  状态实现缺口: stateWarnings,
  样式作用域不符: scopeProblems,
}
console.log(JSON.stringify(report, null, 2))

const fatal = problems.length || missingI18n.length || missingReadme.length || stateWarnings.length || scopeProblems.length
if (fatal) {
  console.error('\n卡片契约守卫未通过：定义 / 词条 / README / 状态实现 必须补齐（明细见上）')
  process.exit(1)
}
console.log(`OK 卡片契约完整：${specs.length} 张卡、目录一一对应、中英词条、README 与状态分支就位`)
