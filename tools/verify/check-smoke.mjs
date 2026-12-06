/** CI 冒烟：桌面挂载、22 张卡全部出内容、零运行时报错（约 20 秒）。
 *  深度回归（21 条脚本、像素级断言）不跑在每次 push 上，发版前手动 `pnpm check:browser`。 */
import assert from 'node:assert/strict'
import path from 'node:path'
import { ALL_CARDS, openBrowser, out, panels, report } from './browser.mjs'

const cards = ALL_CARDS.map((cardId, i) => ({
  uid: `smoke-${cardId}`,
  cardId,
  w: 6,
  h: 6,
  x: 1 + (i % 6) * 8,
  y: 1 + Math.floor(i / 6) * 8,
}))
const harness = await openBrowser({ storage: { 'siyuan-sipage-petal:desk': { cards: [...panels, ...cards] } } })
const { page, errors } = harness
const shots = process.env.VERIFY_NO_SCREENSHOTS ? [] : ['smoke-desktop.png']
try {
  await harness.goto()
  const frames = page.locator('.desk-root .item:not(.is-panel) > .frame')
  await page.waitForFunction(n => document.querySelectorAll('.desk-root .item:not(.is-panel) > .frame').length === n, cards.length, { timeout: 15000 })
  await page.waitForTimeout(400)
  const boxes = await frames.evaluateAll(list => list.map(el => {
    const box = el.querySelector('.body > *')?.getBoundingClientRect()
    return { card: el.dataset.card, ok: !!box && box.width > 0 && box.height > 0 }
  }))
  assert.equal(boxes.length, cards.length, `桌面卡片数 ${boxes.length}，应为 ${cards.length}`)
  const dead = boxes.filter((b) => !b.ok).map((b) => b.card)
  assert.equal(dead.length, 0, `卡片没渲染出内容：${dead.join(', ')}`)
  if (shots.length) await page.screenshot({ path: path.join(out, 'smoke-desktop.png') })
  report('smoke', [`desk mounts and all ${cards.length} cards render non-empty content`, 'no runtime errors'], errors, shots)
} finally {
  await harness.close()
}
