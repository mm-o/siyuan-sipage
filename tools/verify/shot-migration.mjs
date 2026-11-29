/**
 * ⚠️ 非源码 / 不参与打包 —— 结构迁移回归（`pnpm check:browser` 里的一环）
 *
 * 用老版本的存储数据启动一次，断言：
 *   1. 快速记录的 `history[{at}]` 被翻译成 `marks[number]`，旧字段删掉；
 *   2. 迁移版本号写进 `schema` 键；
 *   3. 迁移后的卡片仍能正常渲染（没有因为迁移失败而白屏）。
 */
import assert from 'node:assert/strict'
import { openBrowser } from './browser.mjs'

const legacyQuickNote = {
  target: null,
  format: "text",
  history: [
    { at: Date.now() - 2000, text: "旧数据一", format: "text", title: "今天", id: "old-doc" },
    { at: Date.now() - 1000, text: "旧数据二", format: "todo", title: "今天", id: "old-doc" },
  ],
}

const cards = [{ uid: "qn", cardId: "quicknote", w: 8, h: 8, x: 1, y: 1 }]

const { page, errors, goto, close } = await openBrowser({
  storage: {
    'siyuan-sipage-petal:desk': { cards },
    'siyuan-sipage-petal:quicknote': legacyQuickNote,
  },
})

const checks = []
try {
  await goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(800)

  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem('siyuan-sipage-petal:quicknote')
    const meta = localStorage.getItem('siyuan-sipage-petal:schema')
    return { quicknote: raw ? JSON.parse(raw) : null, schema: meta ? JSON.parse(meta) : null }
  })

  checks.push(`schema 版本: ${JSON.stringify(stored.schema)}`)
  assert.equal(stored.schema?.version, 1, '迁移后必须写入 schema.version = 1')

  checks.push(`marks: ${JSON.stringify(stored.quicknote?.marks)}`)
  assert.ok(Array.isArray(stored.quicknote?.marks) && stored.quicknote.marks.length === 2, 'history 应被翻译成 2 个时间戳')
  assert.equal(stored.quicknote?.history, undefined, '旧字段 history 必须删除')

  const shown = await page.locator('.qn-card').count()
  checks.push(`迁移后卡片仍渲染: ${shown}`)
  assert.ok(shown >= 1, '迁移之后卡片必须正常渲染')

  assert.deepEqual(errors, [], `浏览器不应报错：${errors.join(' | ')}`)
  console.log(JSON.stringify({ checks, browserErrors: errors }, null, 2))
  console.log('OK 结构迁移：旧 history → marks，版本号写入，卡片照常渲染')
} finally {
  await close()
}
