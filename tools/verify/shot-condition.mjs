/**
 * ⚠️ 非源码 / 不参与打包 —— 条件文档卡回归（`pnpm check:browser`）
 *
 * 断言：内置三视图能出结果、点卡片进详情、内置只读、新建视图能保存到 petal、
 * 非 SELECT 语句被拦下（不发明请求，直接落到错误态）。
 */
import assert from 'node:assert/strict'
import { openBrowser } from './browser.mjs'

const cards = [{ uid: 'cond', cardId: 'condition', w: 8, h: 6, x: 1, y: 1 }]
const { page, errors, goto, close } = await openBrowser({ storage: { 'siyuan-sipage-petal:desk': { cards } } })
const checks = []
const sqlCalls = []
page.on('request', (req) => {
  if (req.url().includes('/api/query/sql')) sqlCalls.push(String(req.postDataJSON()?.stmt || ''))
})

try {
  await goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(600)

  /* 1) 卡片：默认视图 7 天没更新，出 2 行 */
  const cardName = (await page.locator('.desk-caption-layer .desk-item-caption').first().textContent())?.trim()
  const cardRows = await page.locator('.cdt-card .cdt-row').count()
  checks.push(`卡片视图: ${cardName} · 行数 ${cardRows}`)
  assert.ok(cardName?.includes('7 天没更新'), '默认应是内置的第一套视图')
  assert.equal(cardRows, 2, '应显示 2 篇文档')

  /* 2) 打开详情：三个内置视图 + 只读提示 */
  await page.evaluate(() => document.querySelector('.item:has(.cdt-card) .frame')?.dispatchEvent(new MouseEvent('click', { bubbles: true })))
  await page.waitForSelector('.desk-expanded .cd-panel', { timeout: 8000 })
  const views = await page.locator('.desk-expanded .cd-view').count()
  const builtinStmt = (await page.locator('.desk-expanded .cd-sql').textContent())?.trim() || ''
  const editorsBefore = await page.locator('.desk-expanded textarea.cd-stmt').count()
  checks.push(`详情视图数: ${views} · 内置 SQL 可见: ${builtinStmt.includes('from blocks')} · 默认编辑框: ${editorsBefore}`)
  assert.ok(views >= 11, '应有至少 11 个内置视图')
  assert.ok(builtinStmt.includes('from blocks'), '内置视图的 SQL 应可见')
  assert.equal(editorsBefore, 0, '默认不该展开编辑框')

  /* 3) 点「修改」才进编辑态；改完保存 → 出现「恢复默认」；点了就回到默认 SQL */
  const builtinSql = builtinStmt
  await page.locator('.desk-expanded button', { hasText: '修改' }).click()
  await page.waitForSelector('.desk-expanded textarea.cd-stmt', { timeout: 4000 })
  checks.push('点「修改」后出现编辑框: 1')
  await page.locator('.desk-expanded textarea.cd-stmt').fill(`${builtinSql} and 1 = 1`)
  await page.locator('.desk-expanded button', { hasText: '保存' }).click()
  await page.waitForTimeout(400)
  const restoreBtn = await page.locator('.desk-expanded button', { hasText: '恢复默认' }).count()
  checks.push(`改内置后出现恢复默认: ${restoreBtn}`)
  assert.equal(restoreBtn, 1, '改过内置后应能恢复默认')
  await page.locator('.desk-expanded button', { hasText: '恢复默认' }).click()
  await page.waitForTimeout(400)
  const reverted = (await page.locator('.desk-expanded .cd-sql').textContent())?.trim() || ''
  /* 内置 SQL 里的时间基准是运行时算的：比较"形状"而不是逐字相同 */
  const shape = (sql) => sql.replace(/\d+/g, "N")
  checks.push(`恢复后 SQL 回到默认: ${shape(reverted) === shape(builtinSql)}`)
  assert.equal(shape(reverted), shape(builtinSql), '恢复默认应把 SQL 还原')

  /* 4) 非法语句：不发送查询，直接错误态（先点「修改」进编辑态） */
  const before = sqlCalls.length
  await page.locator('.desk-expanded button', { hasText: '修改' }).click()
  const stmt = page.locator('.desk-expanded textarea.cd-stmt')
  await stmt.waitFor({ timeout: 4000 })
  await stmt.fill('delete from blocks')
  await page.locator('.desk-expanded button', { hasText: '保存' }).click()
  await page.waitForTimeout(400)
  const errText = (await page.locator('.desk-expanded .cd-state[data-state="error"]').textContent())?.trim()
  checks.push(`非法语句错误: ${errText} · 新增查询 ${sqlCalls.length - before}`)
  assert.ok(errText?.includes('SELECT'), '应提示只允许 SELECT')
  assert.equal(sqlCalls.length - before, 0, '非法语句不应发出查询')

  /* 5) 合法语句：保存并写入 petal（自定义视图跟着工作空间走） */
  await stmt.fill("select id, content as title from blocks where type = 'd' order by updated desc")
  await page.locator('.desk-expanded button', { hasText: '保存' }).click()
  await page.waitForTimeout(600)
  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem('siyuan-sipage-petal:cardState')
    const box = raw ? JSON.parse(raw) : null
    return box?.data?.cond ?? null
  })
  checks.push(`保存的自定义视图: ${stored?.defs?.length ?? 0}`)
  assert.equal(stored?.defs?.length, 1, '自定义视图应存进 petal（cardState → 实例 uid）')

  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 条件文档卡：三视图、只读/可编辑、非法语句拦截、自定义视图持久化')
} finally {
  await close()
}
