/**
 * ⚠️ 非源码 / 不参与打包 —— 卡片内交互统一回归（`pnpm check:browser`）
 *
 * 规则（`CardFrame` 统一实现）：点卡片里的**输入框 / 按钮 / 链接**不打开详情，
 * 点卡片其它区域才打开。这里把三张"能在卡上输入"的卡一起验。
 */
import assert from 'node:assert/strict'
import { openBrowser } from './browser.mjs'

const cards = [
  { uid: 'memo', cardId: 'memo', w: 6, h: 6, x: 1, y: 1 },
  { uid: 'qn', cardId: 'quicknote', w: 6, h: 6, x: 8, y: 1 },
  { uid: 'qs', cardId: 'quicksearch', w: 6, h: 6, x: 15, y: 1 },
  { uid: 'pomo', cardId: 'pomodoro', w: 6, h: 6, x: 1, y: 8 },
]

const { page, errors, goto, close } = await openBrowser({ storage: { 'siyuan-sipage-petal:desk': { cards } } })
const checks = []
const sheets = () => page.locator('.desk-expanded').count()

try {
  await goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(600)

  /* 1) 备忘：点输入框只聚焦 */
  await page.click('.mm-card .mm-input')
  await page.waitForTimeout(250)
  checks.push(`点备忘输入框 → 弹层 ${await sheets()}`)
  assert.equal(await sheets(), 0, '点备忘输入框不应打开详情')
  const memoFocused = await page.evaluate(() => document.activeElement?.className?.includes('mm-input') || document.activeElement?.tagName === 'INPUT')
  checks.push(`备忘输入框聚焦: ${memoFocused}`)
  assert.ok(memoFocused, '点备忘输入框应聚焦')

  /* 2) 快速记录：点输入框只聚焦 */
  await page.click('.qn-card .qf-input, .qn-card .gf')
  await page.waitForTimeout(250)
  checks.push(`点快速记录输入框 → 弹层 ${await sheets()}`)
  assert.equal(await sheets(), 0, '点快速记录输入框不应打开详情')

  /* 3) 快速搜索：点输入框只聚焦 */
  await page.click('.qs-card .qs-input')
  await page.waitForTimeout(250)
  checks.push(`点快速搜索输入框 → 弹层 ${await sheets()}`)
  assert.equal(await sheets(), 0, '点快速搜索输入框不应打开详情')

  /* 4) 番茄钟：点「开始」按钮不应弹详情 */
  await page.click('.pm-card button')
  await page.waitForTimeout(300)
  checks.push(`点番茄钟按钮 → 弹层 ${await sheets()}`)
  assert.equal(await sheets(), 0, '点卡片里的按钮不应打开详情')

  /* 5) 点卡片空白处仍然打开详情 */
  await page.click('.mm-card .mm-head, .mm-card .mm-body', { position: { x: 5, y: 5 } })
  await page.waitForSelector('.desk-expanded', { timeout: 5000 })
  checks.push('点卡片正文 → 详情已打开')
  await page.keyboard.press('Escape')

  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 卡片内交互：输入框/按钮不弹详情，空白处照常打开详情')
} finally {
  await close()
}
