import { chromium } from 'playwright-core'
const ALLOWED = new Set(['18px 18px 6px 6px', '6px 6px 18px 18px', '18px 6px 6px 18px', '6px 18px 18px 6px', '6px'])
const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 950 } })
await page.goto('http://127.0.0.1:6806/', { waitUntil: 'domcontentloaded' })
await page.waitForSelector('#toolbar'); await page.waitForTimeout(6000)
await page.evaluate(() => { const el = document.querySelector('#toolbar [aria-label="思页"]'); if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
await page.waitForSelector('.desk-root', { timeout: 20000 }); await page.waitForTimeout(2000)
const cards = await page.evaluate(() => [...new Set((globalThis.__sipageDesk?.cards || []).filter((c) => !c.cardId.startsWith('@')).map((c) => c.cardId))])
const bad = []
for (const card of cards) {
  const frame = page.locator(`.frame[data-card="${card}"]`).first()
  if (!(await frame.count())) continue
  const box = await frame.boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' })
  await page.waitForTimeout(300)
  const opened = await page.locator('.b3-menu .b3-menu__item', { hasText: '打开' }).first().click().then(() => true).catch(() => false)
  if (!opened) { await page.keyboard.press('Escape'); continue }
  await page.waitForTimeout(900)
  const rows = await page.evaluate(() => {
    const sheet = document.querySelector('.desk-sheet')
    if (!sheet) return []
    const base = getComputedStyle(sheet.querySelector('.desk-sheet-head') || sheet).backgroundColor
    return [...sheet.querySelectorAll('.desk-pane')].map((el) => {
      const s = getComputedStyle(el)
      return { cls: String(el.className).slice(0, 34), r: s.borderRadius, bg: s.backgroundColor, base }
    })
  })
  for (const row of rows) {
    const problems = []
    if (!ALLOWED.has(row.r)) problems.push(`圆角 ${row.r}`)
    if (row.bg !== rows[0]?.bg) problems.push(`底色 ${row.bg} ≠ ${rows[0]?.bg}`)
    if (problems.length) bad.push(`${card} :: ${row.cls} → ${problems.join(' / ')}`)
  }
  await page.keyboard.press('Escape'); await page.waitForTimeout(400)
}
console.log(bad.length ? bad.join('\n') : '全部合规：圆角只有 5 种，底色一致')
await browser.close()
