import path from 'node:path'
import { openBrowser, panels, out } from './browser.mjs'

/* 模拟思源 3.9 的新闪卡接口：queryCards / getRenderModel / getBlockDOM / startSession / reviewCard */
const blocks = {
  b1: '「心流」的三个前提是什么？<mark data-type="mark">目标清晰、即时反馈、难度与能力匹配</mark>',
  b2: 'abandon <mark data-type="mark">v. 放弃；抛弃；遗弃</mark>',
  b3: '为什么间隔重复有效？<mark data-type="mark">在临界点复习，遗忘曲线会变缓</mark>',
  b4: '沉没成本谬误 <mark data-type="mark">已付出的成本不该影响当下决策</mark>',
}
const cards = Object.keys(blocks).map((b, i) => ({
  card: { id: `c${i + 1}`, sourceID: `s${i + 1}`, templateID: 't' },
  reviewState: { state: 'new', due: 0, suspended: false, stateRevisionID: `rev${i + 1}` },
  source: { defaultPresetID: 'p' },
}))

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
    if (p === '/api/flashcard/queryCards') return { code: 0, data: { cards } }
    if (p === '/api/flashcard/getRenderModel') {
      const id = String(request.postDataJSON()?.cardID || '')
      const idx = cards.findIndex((c) => c.card.id === id)
      const blockID = `b${idx + 1}`
      return { code: 0, data: { references: [{ entityType: 'block', entityID: blockID }] } }
    }
    if (p === '/api/block/getBlockDOM') {
      const id = String(request.postDataJSON()?.id || '')
      return { code: 0, data: { dom: `<div data-node-id="${id}">${blocks[id] || ''}</div>` } }
    }
    if (p === '/api/flashcard/listEntities') return { code: 0, data: { entities: [{ entityID: 'r1', payload: { name: '工作笔记' } }] } }
    if (p === '/api/flashcard/startSession' || p === '/api/flashcard/reviewCard') return { code: 0, data: {} }
    return undefined
  },
})

const { page, errors } = harness
await harness.goto()
const frame = page.locator('.frame[data-card="flashcard"]')
await frame.waitFor()
await page.waitForTimeout(800)

const slides = await frame.locator('.fc-slide').count()
const buttons = await frame.locator('.fc-btn').count()
console.log(JSON.stringify({ slides, buttons }))
if (!slides || !buttons) throw new Error(`闪卡没渲染：slides=${slides} buttons=${buttons}`)

await frame.screenshot({ path: path.join(out, 'flashcard-deck.png') })

/* 打分：牌应当飞出去，队列少一张 */
await frame.locator('.fc-btn[data-g="good"]').click()
await page.waitForTimeout(400)
await frame.screenshot({ path: path.join(out, 'flashcard-swipe.png') })

/* 点击卡片下方标题打开详情，详情里也应该有牌与四档 */
await page.locator('.desk-item-caption[data-uid="fc"]').click()
await page.waitForSelector('.desk-sheet', { timeout: 8000 })
await page.waitForTimeout(900)
await page.locator('.desk-sheet').screenshot({ path: path.join(out, 'flashcard-panel.png') })
const sheetSlides = await page.locator('.desk-sheet .fc-slide').count()
console.log(JSON.stringify({ errors, sheetSlides }))

await harness.close()
