import { chromium } from 'playwright-core'
const PANE_RADIUS = '0px'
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
    const s = getComputedStyle(sheet)
    return {
      shell: { r: s.borderRadius, alpha: s.backgroundColor, blur: s.backdropFilter },
      panes: [...sheet.querySelectorAll('.desk-pane')].map((el) => {
        const c = getComputedStyle(el)
        return { cls: String(el.className).slice(0, 34), r: c.borderRadius, bg: c.backgroundColor, blur: c.backdropFilter }
      }),
    }
  })
  if (rows.length === 0) continue
  if (rows.shell.alpha === 'rgba(0, 0, 0, 0)') bad.push(`${card} :: 壳没有铺面`)
  if (!rows.shell.blur.includes('blur')) bad.push(`${card} :: 壳没有背景模糊`)
  for (const row of rows.panes) {
    const problems = []
    if (row.r !== PANE_RADIUS) problems.push(`栏圆角 ${row.r}`)
    if (row.bg !== 'rgba(0, 0, 0, 0)') problems.push(`栏自带底色 ${row.bg}`)
    if (row.blur !== 'none') problems.push('栏又叠了一层模糊')
    if (problems.length) bad.push(`${card} :: ${row.cls} → ${problems.join(' / ')}`)
  }
  await page.keyboard.press('Escape'); await page.waitForTimeout(400)
}
console.log(bad.length ? bad.join('\n') : '全部合规：壳一块玻璃，栏无底无角无模糊')
await browser.close()
