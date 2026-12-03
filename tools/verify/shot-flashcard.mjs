import path from 'node:path'
import { openBrowser, panels, out } from './browser.mjs'

/* 模拟思源的原生闪卡接口：卡包、到期卡、评分 */
const cards = [
  { deckID: 'deck-a', cardID: 'c1', blockID: 'b1' },
  { deckID: 'deck-a', cardID: 'c2', blockID: 'b2' },
  { deckID: 'deck-a', cardID: 'c3', blockID: 'b3' },
  { deckID: 'deck-a', cardID: 'c4', blockID: 'b4' },
].map((c) => ({ ...c, reps: 2, lapses: 0, state: 1, lastReview: 0, nextDues: {} }))
const content = {
  b1: '「心流」的三个前提是什么？==目标清晰、即时反馈、难度与能力匹配==',
  b2: 'abandon ==v. 放弃；抛弃；遗弃==',
  b3: '为什么间隔重复有效？==在临界点复习，遗忘曲线会变缓==',
  b4: '沉没成本谬误 ==已付出的成本不该影响当下决策==',
}

const hist = {}
const d = new Date()
d.setDate(d.getDate() - 69)
for (let i = 0; i < 70; i++) {
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const n = [0, 2, 5, 0, 7, 3, 0, 6, 9, 4][i % 10]
  if (n) hist[key] = { easy: Math.round(n * 0.7), again: n - Math.round(n * 0.7) }
  d.setDate(d.getDate() + 1)
}

const harness = await openBrowser({
  storage: {
    'siyuan-sipage-petal:desk': { cards: [...panels, { uid: 'fc', cardId: 'flashcard', w: 9, h: 9, x: 2, y: 9 }] },
    'siyuan-sipage-petal:cardState': { data: { fc: { deckID: '', history: hist, goal: 20 } } },
  },
  api: (request) => {
    const p = new URL(request.url()).pathname
    if (p === '/api/riff/getRiffDecks') return { code: 0, data: [{ id: 'deck-a', name: '工作笔记', size: 4 }, { id: 'deck-b', name: '英语', size: 12 }] }
    if (p === '/api/riff/getRiffDueCards') return { code: 0, data: { cards, unreviewedCount: cards.length, unreviewedNewCardCount: 0, unreviewedOldCardCount: cards.length } }
    if (p === '/api/query/sql') {
      const stmt = String(request.postDataJSON()?.stmt || '')
      if (stmt.includes("from blocks where id in")) {
        return { code: 0, data: Object.entries(content).map(([id, c]) => ({ id, content: c, type: 'p' })) }
      }
    }
    if (p === '/api/riff/reviewRiffCard') return { code: 0, data: null }
    return undefined
  },
})
const { page, errors } = harness
page.on('console', (m) => { if (m.type() === 'error') console.log('PAGE-ERR', m.text().slice(0, 160)) })
await harness.goto()
const frame = page.locator('.frame[data-card="flashcard"]')
await frame.waitFor()
await page.waitForTimeout(800)
await frame.screenshot({ path: path.join(out, 'flashcard-deck.png') })
await frame.locator('.fc-btn[data-g="good"]').click()
await page.waitForTimeout(400)
await frame.locator('.fc-open').click({ force: true })
await page.waitForSelector('.desk-sheet', { timeout: 8000 })
await page.waitForTimeout(900)
await page.locator('.desk-sheet').screenshot({ path: path.join(out, 'flashcard-panel.png') })
console.log(JSON.stringify({ errors, left: await frame.locator('.fc-slide').count() }))
await harness.close()
