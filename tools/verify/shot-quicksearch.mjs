/**
 * ⚠️ 非源码 / 不参与打包 —— 快速搜索卡回归（`pnpm check:browser`）
 *
 * 断言：输入即搜、点输入框只聚焦（不弹详情）、键盘选择、空态 / 错误态、
 * 详情里的三档范围与最近搜索。
 */
import assert from 'node:assert/strict'
import { openBrowser } from './browser.mjs'

const cards = [{ uid: 'qs', cardId: 'quicksearch', w: 8, h: 6, x: 1, y: 1 }]
const { page, errors, goto, close } = await openBrowser({ storage: { 'siyuan-sipage-petal:desk': { cards } } })

const checks = []
const sqlCalls = []
page.on('request', (req) => {
  if (req.url().includes('/api/query/sql')) sqlCalls.push(String(req.postDataJSON()?.stmt || ''))
})
try {
  await goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(400)

  checks.push(`卡片渲染: ${await page.locator('.qs-card').count()}`)
  assert.ok((await page.locator('.qs-card').count()) >= 1, '快速搜索卡应渲染')

  await page.locator('.qs-state[data-state="empty"]').waitFor({ timeout: 4000 })
  checks.push('初始空态: 有')

  /* 1) 输入即搜 */
  await page.fill('.qs-card .qs-input', '项目')
  await page.waitForTimeout(500)
  const rows = await page.locator('.qs-card .qs-row').count()
  checks.push(`结果行: ${rows}`)
  assert.ok(rows >= 2, '应出现 2 条结果')

  /* 2) 键盘选择 */
  await page.press('.qs-card .qs-input', 'ArrowDown')
  const down = await page.locator('.qs-card .qs-row.is-on').first().textContent()
  await page.press('.qs-card .qs-input', 'ArrowUp')
  const up = await page.locator('.qs-card .qs-row.is-on').first().textContent()
  checks.push(`键盘选择: ↓=${down?.slice(0, 6)} ↑=${up?.slice(0, 6)}`)
  assert.notEqual(down, up, '↑/↓ 应切换选中行')

  /* 3) 点输入框只聚焦，不打开详情 */
  await page.click('.qs-card .qs-input')
  await page.waitForTimeout(300)
  const sheets = await page.locator('.desk-expanded').count()
  checks.push(`点输入框后的弹层数: ${sheets}`)
  assert.equal(sheets, 0, '点输入框不应打开详情')

  /* 4) 错误态 */
  await page.fill('.qs-card .qs-input', 'boom')
  await page.waitForTimeout(500)
  const err = await page.locator('.qs-state[data-state="error"]').count()
  checks.push(`错误态: ${err}`)
  assert.equal(err, 1, '搜索失败应显示错误态')

  /* 5) Esc 清空 → 空态；点空态区域才打开详情 */
  await page.press('.qs-card .qs-input', 'Escape')
  await page.waitForTimeout(200)
  await page.click('.qs-card .qs-state')
  await page.waitForSelector('.desk-expanded .qsp', { timeout: 8000 })

  const chips = await page.locator('.desk-expanded .qsp-mode').count()
  const recent = await page.locator('.desk-expanded .qsp-word').count()
  checks.push(`范围按钮: ${chips} · 最近搜索: ${recent}`)
  assert.equal(chips, 3, '应有 全部/标题/正文 三档')
  assert.ok(recent >= 1, '成功的搜索应记进最近搜索')

  await page.fill('.desk-expanded .qsp-input', '项目')
  await page.waitForTimeout(500)
  await page.locator('.desk-expanded .qsp-mode', { hasText: '正文' }).click()
  await page.waitForTimeout(400)
  checks.push(`正文范围结果: ${await page.locator('.desk-expanded .qsp-row').count()}`)

  /* 6) 刷新后：关键词清空、不自动发搜索（只保留最近搜索） */
  const beforeReload = sqlCalls.length
  await page.reload()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(800)
  const keywordAfter = await page.inputValue('.qs-card .qs-input')
  const searchAfter = sqlCalls.slice(beforeReload).filter((stmt) => /content like/i.test(stmt)).length
  checks.push(`刷新后：关键词="${keywordAfter}" · 自动搜索 ${searchAfter} 次`)
  assert.equal(keywordAfter, '', '刷新后输入框应清空')
  assert.equal(searchAfter, 0, '刷新后不应自动搜索')

  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 快速搜索：输入即搜、键盘选择、点输入框不弹层、空/错误态、详情范围与最近搜索都正常')
} finally {
  await close()
}
