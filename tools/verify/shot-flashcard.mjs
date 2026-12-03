import path from 'node:path'
import { openBrowser, panels, out } from './browser.mjs'

const harness = await openBrowser({
  storage: { 'siyuan-sipage-petal:desk': { cards: [...panels, { uid: 'fc', cardId: 'flashcard', w: 8, h: 7, x: 2, y: 9 }] } },
})
const { page, errors } = harness
await harness.goto()
const frame = page.locator('.frame[data-card="flashcard"]')
await frame.waitFor()
await page.waitForTimeout(600)
await frame.screenshot({ path: path.join(out, 'flashcard-front.png') })
await frame.locator('.fc-stage').click()
await page.waitForTimeout(500)
await frame.screenshot({ path: path.join(out, 'flashcard-back.png') })
await frame.locator('.fc-grade[data-g="easy"]').click()
await page.waitForTimeout(400)
const step = await frame.locator('.fc-step').textContent()
await page.evaluate(() => document.querySelector('.frame[data-card="flashcard"]').dispatchEvent(new MouseEvent('click', { bubbles: true })))
await page.waitForSelector('.desk-sheet', { timeout: 8000 })
await page.waitForTimeout(800)
await page.locator('.desk-sheet').screenshot({ path: path.join(out, 'flashcard-panel.png') })
console.log(JSON.stringify({ step: step.trim(), errors }, null, 1))
await harness.close()
