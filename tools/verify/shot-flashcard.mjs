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
].map(([front, back], i) => ({ id: `s${i}`, front, back, due: now, ivl: i % 3, seen: i }))

/* 造两周历史，让统计有意义 */
const hist = {}
const d = new Date()
d.setDate(d.getDate() - 13)
for (let i = 0; i < 14; i++) {
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const n = [0, 3, 6, 2, 8, 5, 0, 4, 9, 7, 3, 6, 5, 4][i]
  if (n) hist[key] = { easy: Math.round(n * 0.7), again: n - Math.round(n * 0.7) }
  d.setDate(d.getDate() + 1)
}
const todayKey = Object.keys(hist).pop()

const harness = await openBrowser({
  storage: {
    'siyuan-sipage-petal:desk': { cards: [...panels, { uid: 'fc', cardId: 'flashcard', w: 9, h: 9, x: 2, y: 9 }] },
    'siyuan-sipage-petal:cardState': { data: { fc: { items, history: hist, stats: { day: todayKey, easy: 5, again: 2 } } } },
  },
})
const { page, errors } = harness
await harness.goto()
const frame = page.locator('.frame[data-card="flashcard"]')
await frame.waitFor()
await page.waitForTimeout(700)
await frame.screenshot({ path: path.join(out, 'flashcard-deck.png') })

/* 点卡片只翻面，不应打开详情 */
await frame.locator('.fc-deck').click({ position: { x: 40, y: 40 }, force: true })
await page.waitForTimeout(400)
const sheetAfterCardClick = await page.locator('.desk-sheet').count()
/* 小圆点才开详情 */
await frame.locator('.fc-open').click({ force: true })
await page.waitForSelector('.desk-sheet', { timeout: 8000 })
await page.waitForTimeout(900)
await page.locator('.desk-sheet').screenshot({ path: path.join(out, 'flashcard-panel.png') })
console.log(JSON.stringify({ errors, sheetAfterCardClick }))
await harness.close()
