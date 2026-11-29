/**
 * ⚠️ 非源码 / 不参与打包 —— 习惯打卡卡回归（`pnpm check:browser`）
 *
 * 断言：三个预置习惯 → 点圆圈打卡（1/3）→ 刷新后仍是 1/3（落盘）→ 详情 28 格 → 格子里再点一次取消。
 */
import assert from 'node:assert/strict'
import { openBrowser, out } from './browser.mjs'
import path from 'node:path'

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

  /* 打第一个卡 */
  await page.locator('.hb-card .hb-row .hb-check').first().click()
  await page.waitForTimeout(300)
  const done = await page.locator('.hb-card .hb-check.is-done').count()
  checks.push(`打卡后已勾: ${done} · 标题: ${await caption()}`)
  assert.equal(done, 1, '点一下应勾上')
  assert.match(await caption(), /1\/3/)

  /* 刷新后仍在（写进 petal） */
  await page.reload()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(600)
  const afterReload = await page.locator('.hb-card .hb-check.is-done').count()
  checks.push(`刷新后已勾: ${afterReload}`)
  assert.equal(afterReload, 1, '打卡结果应落盘')

  /* 详情：28 格 + 再点一次取消 */
  await page.evaluate(() => document.querySelector('.hb-card')?.closest('.item')?.querySelector('.frame')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  await page.waitForSelector('.hb-panel')
  await page.waitForTimeout(400)
  const cells = await page.locator('.hb-panel .hb-cell').count()
  const doneCells = await page.locator('.hb-panel .hb-cell.is-done').count()
  checks.push(`详情格子: ${cells} · 已打卡格: ${doneCells}`)
  assert.equal(cells, 28, '最近 28 天')
  assert.equal(doneCells, 1, '今天那一格应已打卡')

  await page.locator('.hb-panel .hb-cell.is-done').first().click()
  await page.waitForTimeout(300)
  checks.push(`取消后已打卡格: ${await page.locator('.hb-panel .hb-cell.is-done').count()}`)
  assert.equal(await page.locator('.hb-panel .hb-cell.is-done').count(), 0, '再点一次取消打卡')

  await page.screenshot({ path: path.join(out, 'habit-detail.png') })
  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 习惯打卡：预置习惯、圆圈打卡、刷新保留、28 天格子可补卡/取消')
} finally {
  await h.close()
}
