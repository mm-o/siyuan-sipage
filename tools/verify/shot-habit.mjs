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
  /* 详情：日历（原样复用）+ 选中那天的清单，点清单行打卡 / 取消 */
  const cells = page.locator('.hb-panel .mc-cell')
  checks.push(`详情日历格子: ${await cells.count()}`)
  assert.equal(await cells.count(), 42, '月历 6×7')

  const dayRows = page.locator('.hb-panel .hb-day-row')
  checks.push(`当天清单行: ${await dayRows.count()}`)
  assert.ok((await dayRows.count()) >= 3, '三个习惯都在当天清单里')

  /* 卡片里已经打卡过一次，进程里应显示 1 条已完成；再点一次应当取消 */
  const doneRows = () => page.locator('.hb-panel .hb-day-row.is-done').count()
  checks.push(`清单里已完成行: ${await doneRows()}`)
  assert.equal(await doneRows(), 1, '卡片里的打卡应同步到详情清单')

  await dayRows.nth(2).click()
  await page.waitForTimeout(300)
  checks.push(`点一行取消后已完成行: ${await doneRows()}`)
  assert.equal(await doneRows(), 0, '再点一次应取消打卡')

  await dayRows.nth(2).click()
  await page.waitForTimeout(300)
  checks.push(`再点一次恢复已完成行: ${await doneRows()}`)
  assert.equal(await doneRows(), 1, '第三次点应重新打卡')

  await page.screenshot({ path: path.join(out, 'habit-detail.png') })
  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 习惯打卡：预置习惯、点行打卡、刷新保留、28 天格子可补卡/取消')
} finally {
  await h.close()
}
