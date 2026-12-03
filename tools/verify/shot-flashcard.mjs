import path from 'node:path'
import { openBrowser, panels, out } from './browser.mjs'

const now = Date.now()
const items = [
  ['「心流」的三个前提？', '目标清晰、即时反馈、难度与能力匹配'],
  ['abandon', 'v. 放弃；抛弃；遗弃'],
  ['为什么间隔重复有效？', '在「快忘记」的临界点复习，遗忘曲线会变缓'],
  ['沉没成本谬误', '已经付出且收不回的成本，不该影响当下的决策'],
  ['费曼技巧的核心', '把知识讲给外行听懂，讲不通的地方就是没懂的地方'],
  ['OKR 与 KPI 的区别', 'OKR 定方向与野心，KPI 保底线与稳定'],
].map(([front, back], i) => ({ id: `s${i}`, front, back, due: now, ivl: 0, seen: 0 }))

const harness = await openBrowser({
  storage: {
    'siyuan-sipage-petal:desk': { cards: [...panels, { uid: 'fc', cardId: 'flashcard', w: 9, h: 9, x: 2, y: 9 }] },
    'siyuan-sipage-petal:cardState': { data: { fc: { items, stats: { day: '2026-12-03', easy: 5, again: 2 } } } },
  },
})
const { page, errors } = harness
await harness.goto()
const frame = page.locator('.frame[data-card="flashcard"]')
await frame.waitFor()
await page.waitForTimeout(600)
await frame.screenshot({ path: path.join(out, 'flashcard-deck.png') })

/* 连点四次，检查：牌不重复、顺序稳定、颜色跟着卡走 */
const seen = []
for (let i = 0; i < 4; i++) {
  const ids = await frame.locator('.fc-slide').evaluateAll((els) => els.map((el) => el.textContent.trim()))
  seen.push(ids)
  await frame.locator('.fc-btn[data-g="good"]').click()
  await page.waitForTimeout(320)
}
const texts = await frame.locator('.fc-slide').evaluateAll((els) => els.map((el) => el.textContent.trim()))
console.log(JSON.stringify({ errors, rounds: seen, now: texts }, null, 1))
await harness.close()
