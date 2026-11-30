import { openBrowser } from '../verify/browser.mjs'
const ALL = ['clock', 'calendar', 'english', 'yiyan', 'shici', 'weather', 'countdown', 'heatmap', 'pomodoro', 'daily', 'quicknote', 'memo', 'docstats', 'quickopen', 'recent', 'quicksearch', 'condition', 'shortcut', 'block', 'habit']
const h = await openBrowser({ viewport: { width: 1440, height: 1000 }, storage: {
  'siyuan-sipage-petal:desk': { cards: [{ uid: 'shot', cardId: 'clock', w: 8, h: 4, x: 2, y: 2 }], known: ALL },
  'siyuan-sipage-petal:appearance': { cell: 36, motion: false, captions: true },
} })
const { page } = h
try {
  await h.goto()
  await page.waitForSelector('.desk-root')
  await page.waitForTimeout(1500)
  const info = await page.evaluate(() => {
    const item = document.querySelector('.item')
    const frame = item?.querySelector('.frame')
    const r = frame?.getBoundingClientRect()
    const cs = frame ? getComputedStyle(frame) : null
    return {
      itemCount: document.querySelectorAll('.item').length,
      itemOuter: item?.outerHTML.slice(0, 300),
      rect: r && { x: r.x, y: r.y, w: r.width, h: r.height },
      visibility: cs?.visibility, opacity: cs?.opacity, display: cs?.display,
      anim: cs?.animationName,
    }
  })
  console.log(JSON.stringify(info, null, 1))
  const loc = page.locator('.item[data-uid="shot"] .frame')
  console.log('count', await loc.count())
  await page.screenshot({ path: 'E:/Github/siyuan-desk-cards/img/dbg.png' })
  await frameShot(page)
} finally { await h.close() }

async function frameShot(page) {
  try {
    await page.locator('.item .frame').first().screenshot({ path: 'E:/Github/siyuan-desk-cards/img/dbg-frame.png', timeout: 5000 })
    console.log('frame shot ok')
  } catch (e) { console.log('frame shot fail', e.message.split('\n')[0]) }
}
