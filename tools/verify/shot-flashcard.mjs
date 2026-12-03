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
    'siyuan-sipage-petal:desk': { cards: [...panels, { uid: 'fc', cardId: 'flashcard', w: 9, h: 8, x: 2, y: 9 }] },
    'siyuan-sipage-petal:cardState': { data: { fc: { items } } },
  },
})
const { page, errors } = harness
await harness.goto()
const frame = page.locator('.frame[data-card="flashcard"]')
await frame.waitFor()
await page.waitForTimeout(700)
await frame.screenshot({ path: path.join(out, 'flashcard-deck.png') })

/* 拖到一半：右边绿、左边红的分色与判定章 */
const deck = frame.locator('.fc-deck')
const box = await deck.boundingBox()
await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
await page.mouse.down()
await page.mouse.move(box.x + box.width / 2 + 45, box.y + box.height / 2 - 6, { steps: 6 })
await page.waitForTimeout(200)
await frame.screenshot({ path: path.join(out, 'flashcard-swipe-right.png') })
await page.mouse.move(box.x + box.width / 2 - 45, box.y + box.height / 2 - 6, { steps: 8 })
await page.waitForTimeout(200)
await frame.screenshot({ path: path.join(out, 'flashcard-swipe-left.png') })
await page.mouse.up()
await page.waitForTimeout(500)

/* 翻面 */
await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
await page.waitForTimeout(400)
await frame.screenshot({ path: path.join(out, 'flashcard-back.png') })
console.log(JSON.stringify({ errors, slides: await frame.locator('.fc-slide').count() }))
await harness.close()
