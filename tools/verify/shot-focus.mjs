/**
 * ⚠️ 非源码 / 不参与打包 —— 焦点日期联动回归（`pnpm check:browser`）
 *
 * 断言：在日历详情里点某一天之后，
 *   1. 日记卡标题跟着变（看到的是那一天）；
 *   2. 快速记录卡的"目标"跟着变（写入目标是那天的日记）；
 *   3. 快速记录写完落到那天的日记（appendBlock 的 parentID = 该日日记）。
 */
import assert from 'node:assert/strict'
import { openBrowser } from './browser.mjs'

const cards = [
  { uid: 'cal', cardId: 'calendar', w: 8, h: 6, x: 1, y: 1 },
  { uid: 'daily', cardId: 'daily', w: 6, h: 6, x: 10, y: 1 },
  { uid: 'qn', cardId: 'quicknote', w: 6, h: 6, x: 17, y: 1 },
]

const { page, errors, goto, close } = await openBrowser({
  storage: { 'siyuan-sipage-petal:desk': { cards } },
  /* 联动回归需要"任意一天都有日记"：覆盖日记相关接口，其余仍走默认桩 */
  api: (request) => {
    const pathname = new URL(request.url()).pathname
    const body = request.postDataJSON() || {}
    if (pathname === '/api/query/sql') {
      const stmt = String(body.stmt || '')
      if (stmt.includes("name = 'custom-dailynote-")) return { code: 0, data: [{ id: 'daily-doc' }] }
      if (/from blocks where id = 'daily-doc'/.test(stmt)) return { code: 0, data: [{ title: '焦点日记' }] }
      if (/root_id = 'daily-doc'/.test(stmt)) {
        if (/sum\(length\)/.test(stmt)) return { code: 0, data: [{ words: 12, blocks: 1 }] }
        if (/type = 'i'/.test(stmt)) return { code: 0, data: [] }
        return { code: 0, data: [{ type: 'p', content: '焦点那天的日记正文' }] }
      }
      return undefined
    }
    if (pathname === '/api/filetree/createDailyNote') return { code: 0, data: { id: 'daily-doc' } }
    return undefined
  },
})
const checks = []
const appends = []

page.on('request', (req) => {
  if (req.url().includes('/api/block/appendBlock')) appends.push(req.postDataJSON())
})

try {
  await goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(600)

  const dailyTitleBefore = (await page.locator('.desk-caption-layer [data-uid="daily"]').first().textContent())?.trim()
  const qnTargetBefore = (await page.locator('.desk-caption-layer [data-uid="qn"]').first().textContent())?.trim()
  checks.push(`初始：日记=${dailyTitleBefore} · 快速记录目标=${qnTargetBefore}`)

  /* 打开日历详情，点一个"非今天"的日期格 */
  await page.click('.desk-root .item:has(.cal-root)')
  await page.waitForSelector('.desk-expanded .cal-panel', { timeout: 8000 })
  const cell = page.locator('.desk-expanded .cal-cell:not(.is-today)').first()
  const cellText = (await cell.textContent())?.trim()
  await cell.click()
  await page.waitForTimeout(500)
  checks.push(`点了日历的格: ${cellText?.slice(0, 24)}`)

  /* 关掉弹窗看卡片 */
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)

  const dailyTitleAfter = (await page.locator('.desk-caption-layer [data-uid="daily"]').first().textContent())?.trim()
  const qnTargetAfter = (await page.locator('.desk-caption-layer [data-uid="qn"]').first().textContent())?.trim()
  checks.push(`选中后：日记=${dailyTitleAfter} · 快速记录目标=${qnTargetAfter}`)
  assert.notEqual(dailyTitleAfter, dailyTitleBefore, '日记卡标题应跟随焦点日期变化')
  assert.notEqual(qnTargetAfter, qnTargetBefore, '快速记录的目标应跟随焦点日期变化')

  /* 快速记录写一条：应落到"那一天的日记" */
  await page.fill('.qn-card .gf', '联动回归：写到焦点那天')
  await page.press('.qn-card .gf', 'Enter')
  await page.waitForTimeout(900)
  checks.push(`写入次数: ${appends.length} · parentID=${appends.at(-1)?.parentID}`)
  assert.equal(appends.length >= 1, true, '应按回车写入')
  assert.equal(appends.at(-1)?.parentID, 'daily-doc', '应写到模拟的日记文档里')

  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 焦点联动：日历选日期后，日记卡与快速记录一起跟，写入落到那天的日记')
} finally {
  await close()
}
