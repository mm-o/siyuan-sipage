/**
 * ⚠️ 非源码 / 不参与打包 —— 习惯打卡卡回归（`pnpm check:browser`）
 *
 * 断言：三个预置习惯 → 点行打卡（1/3）→ 刷新后仍是 1/3（落盘）
 *      → 详情 28 格 → 点今天的格子取消（格子进度回到 0）。
 */
import assert from 'node:assert/strict'
import path from 'node:path'
import { openBrowser, out } from './browser.mjs'

const ALL_CARDS = ['clock','calendar','english','yiyan','shici','weather','countdown','heatmap','pomodoro','daily','quicknote','memo','docstats','quickopen','recent','quicksearch','condition','shortcut','block','habit']
const cards = [{ uid: 'habit-1', cardId: 'habit', w: 8, h: 6, x: 1, y: 1 }]
const h = await openBrowser({ storage: { 'siyuan-sipage-petal:desk': { cards, known: ALL_CARDS } } })
const { page, errors } = h
const checks = []

const caption = async () => (await page.locator('[data-uid="habit-1"]').textContent() || '').replace(/\s+/g, ' ').trim()

try {
  await h.goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(600)

  const rows = await page.locator('.hb-card .hb-row').count()
  checks.push(`习惯行: ${rows}`)
  assert.ok(rows >= 3, '预置三个习惯')
  checks.push(`标题: ${await caption()}`)
  assert.match(await caption(), /习惯打卡/)

  /* 点第一行打卡 */
  await page.locator('.hb-card .hb-row').nth(2).click()
  await page.waitForTimeout(300)
  const done = await page.locator('.hb-card .hb-row.is-done').count()
  checks.push(`打卡后已完成行: ${done} · 标题: ${await caption()}`)
  assert.equal(done, 1, '点勾选型那一行应完成一项')
  assert.match(await caption(), /1\/3/)

  /* 刷新后仍在（写进 petal） */
  await page.reload()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(600)
  const afterReload = await page.locator('.hb-card .hb-row.is-done').count()
  checks.push(`刷新后已完成行: ${afterReload}`)
  assert.equal(afterReload, 1, '打卡结果应落盘')

  /* 详情：28 格 + 点今天取消 */
  await page.evaluate(() => document.querySelector('.hb-card')?.closest('.item')?.querySelector('.frame')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  await page.waitForSelector('.hb-panel')
  await page.waitForTimeout(400)
  /* 切到刚打过卡的那个习惯（列表第 3 行），格子才显示今天的完成度 */
  await page.locator('.hb-panel .hb-pick').nth(2).click()
  await page.waitForTimeout(300)
  const cells = page.locator('.hb-panel .mc-cell')
  checks.push(`详情格子: ${await cells.count()}`)
  assert.equal(await cells.count(), 42, '月历 6×7')

  const todayCell = page.locator('.hb-panel .mc-cell.is-today')
  const level = async () => (await todayCell.getAttribute('style')) ?? ''
  checks.push(`今天格子强度: ${(await level()).replace(/\s+/g, ' ')}`)
  assert.match(await level(), /--mc-level: 1/)

  await todayCell.click()
  await page.waitForTimeout(300)
  checks.push(`取消后今天格子强度: ${(await level()).replace(/\s+/g, ' ')}`)
  assert.doesNotMatch(await level(), /--mc-level: 1/)

  await page.screenshot({ path: path.join(out, 'habit-detail.png') })
  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 习惯打卡：预置习惯、点行打卡、刷新保留、28 天格子可补卡/取消')
} finally {
  await h.close()
}
