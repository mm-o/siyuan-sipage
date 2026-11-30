/**
 * 推文配图采集：把 20 张卡在「小 / 中 / 大」三种尺寸下各截一张，再把详情弹窗截一张。
 *
 * - 用 dev 验证页（dev-dist）渲染，数据全部来自本脚本自带的 mock，不碰真实工作空间
 * - 单格 36px、DPR 2，出图可以直接贴论坛
 * - 输出：E:/Github/siyuan-desk-cards/img/raw/*.png
 */
import fs from 'node:fs'
import path from 'node:path'
import { openBrowser } from '../verify/browser.mjs'

const OUT = 'E:/Github/siyuan-desk-cards/img/raw'
fs.mkdirSync(OUT, { recursive: true })

const ALL = ['clock', 'calendar', 'english', 'yiyan', 'shici', 'weather', 'countdown', 'heatmap', 'pomodoro', 'daily', 'quicknote', 'memo', 'docstats', 'quickopen', 'recent', 'quicksearch', 'condition', 'shortcut', 'block', 'habit']

/** 每张卡三个尺寸（格）：小 / 中 / 大。已按 constrain 的 step / min 取整 */
const SIZES = {
  clock: [[4, 4], [8, 4], [4, 8]],
  calendar: [[6, 4], [8, 6], [10, 8]],
  english: [[4, 4], [6, 6], [10, 6]],
  yiyan: [[4, 4], [6, 6], [10, 6]],
  shici: [[4, 4], [6, 6], [10, 6]],
  weather: [[4, 4], [6, 6], [10, 6]],
  countdown: [[4, 4], [6, 6], [10, 6]],
  heatmap: [[6, 4], [8, 6], [12, 6]],
  pomodoro: [[4, 4], [6, 6], [8, 4]],
  daily: [[4, 4], [6, 6], [8, 6]],
  quicknote: [[4, 4], [6, 6], [10, 6]],
  memo: [[4, 4], [6, 6], [10, 6]],
  docstats: [[6, 6], [9, 9], [12, 6]],
  quickopen: [[4, 4], [6, 6], [8, 6]],
  recent: [[4, 4], [6, 6], [8, 6]],
  quicksearch: [[6, 4], [8, 4], [10, 6]],
  condition: [[4, 4], [6, 6], [10, 6]],
  shortcut: [[4, 4], [6, 6], [8, 8]],
  block: [[4, 4], [6, 6], [8, 6]],
  habit: [[4, 4], [6, 6], [8, 6]],
}

const pad = n => String(n).padStart(2, '0')
const ymd = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
const iso = d => `${ymd(d).slice(0, 4)}-${ymd(d).slice(4, 6)}-${ymd(d).slice(6, 8)}`

/** 假的 open-meteo：北京 7 度晴，7 日预报 */
function openMeteo() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), 0, 0)
  const times = []
  for (let i = 0; i < 48; i++) {
    const d = new Date(start.getTime() + i * 3600_000)
    times.push(`${iso(d)}T${pad(d.getHours())}:00`)
  }
  const base = [7, 6, 5, 4, 3, 3, 4, 6, 9, 12, 14, 15, 15, 14, 12, 10, 9, 8, 7, 6, 5, 5, 4, 4]
  const codes = [0, 0, 0, 1, 1, 1, 2, 2, 1, 0, 0, 1, 2, 2, 3, 3, 2, 1, 0, 0, 0, 1, 1, 2]
  const days = []
  const max = [9, 11, 12, 8, 6, 7, 10]
  const min = [-2, -1, 1, 3, 2, 0, -1]
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    days.push({ date: iso(d), code: [0, 1, 2, 3, 61, 2, 0][i], max: max[i], min: min[i], sunrise: `${iso(d)}T07:12`, sunset: `${iso(d)}T16:49` })
  }
  const hourly = { time: times, weather_code: times.map((_, i) => codes[i % 24]), temperature_2m: times.map((_, i) => base[i % 24]) }
  return {
    current: { temperature_2m: 7, apparent_temperature: 4, relative_humidity_2m: 42, wind_speed_10m: 12, weather_code: 0, is_day: 1, time: `${iso(now)}T${pad(now.getHours())}:00` },
    hourly,
    daily: { time: days.map(d => d.date), weather_code: days.map(d => d.code), temperature_2m_max: max, temperature_2m_min: min, sunrise: days.map(d => d.sunrise), sunset: days.map(d => d.sunset) },
  }
}

/** 一年份的热力数据：今天往前 371 天，随机但稳定 */
function heatRows() {
  const rows = []
  const today = new Date()
  let seed = 7
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648)
  for (let i = 370; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
    const weekday = d.getDay()
    const base = weekday === 0 || weekday === 6 ? 2 : 7
    const n = Math.round(base * (0.3 + rnd() * 1.9))
    if (n > 0) rows.push({ day: ymd(d), n })
  }
  return rows
}
const HEAT = heatRows()

const DOCS = [
  { id: 'doc-1', title: '思源卡片桌面的信息密度设计', box: 'box-work', hpath: '/产品/卡片桌面/信息密度', words: 18240 },
  { id: 'doc-2', title: '2026-11-29', box: 'box-diary', hpath: '/日记/2026/11', words: 960 },
  { id: 'doc-3', title: 'PRD：页签式卡片工作台', box: 'box-work', hpath: '/产品/需求', words: 12060 },
  { id: 'doc-4', title: '读书笔记 · 卡片笔记写作法', box: 'box-read', hpath: '/阅读/方法', words: 7420 },
  { id: 'doc-5', title: '每周复盘 W48', box: 'box-work', hpath: '/工作/复盘', words: 3200 },
  { id: 'doc-6', title: '前端性能：一次首屏优化记录', box: 'box-tech', hpath: '/技术/性能', words: 5100 },
  { id: 'doc-7', title: '习惯打卡：从坚持到自动化', box: 'box-life', hpath: '/生活/习惯', words: 2100 },
  { id: 'doc-8', title: '2026-11-28', box: 'box-diary', hpath: '/日记/2026/11', words: 1180 },
]

/** 覆盖到验证页的桩接口：给它一份"像真的"数据 */
function mockApi(request) {
  const pathname = new URL(request.url()).pathname
  const body = request.postDataJSON() || {}
  const stmt = String(body.stmt || '')

  if (pathname === '/api/network/forwardProxy') {
    const url = String(body.url || '')
    if (body.responseEncoding === 'base64') return undefined
    if (url.includes('api.open-meteo.com')) return { code: 0, data: { contentType: 'application/json', body: JSON.stringify(openMeteo()) } }
    if (url.includes('getLocation')) return { code: 0, data: { body: JSON.stringify({ code: 200, data: { name: '北京', lat: 39.9042, lon: 116.4074, adm1: '北京市', adm2: '北京', adm3: '' } }) } }
    if (url.includes('city.js')) return { code: 0, data: { body: 'var city_data = {"北京市":{"北京市":{"东城区":{"AREAID":"101010100","NAMECN":"东城区"}}}}' } }
    return { code: 0, data: { body: JSON.stringify({ code: 0, data: [] }) } }
  }

  if (pathname === '/api/query/sql') {
    /* 写作热力图 */
    if (/select day, count\(distinct id\) as n from/.test(stmt)) return { code: 0, data: HEAT }
    if (/select a.name as attr, count\(\*\) as n from blocks b/.test(stmt)) return { code: 0, data: [] }
    /* 文档统计：总量 */
    if (/count\(\*\) from blocks where type = 'd'\) as docs/.test(stmt)) return { code: 0, data: [{ docs: 44, words: 890412, today: 1, week: 4, month: 12 }] }
    /* 文档统计：笔记本分布 */
    if (/group by box having docs > 0/.test(stmt)) {
      return { code: 0, data: [
        { box: 'box-work', docs: 18, words: 412000 },
        { box: 'box-tech', docs: 12, words: 268000 },
        { box: 'box-read', docs: 7, words: 132000 },
        { box: 'box-diary', docs: 5, words: 54000 },
        { box: 'box-life', docs: 2, words: 24000 },
      ] }
    }
    if (/select id, name from notebooks/.test(stmt)) {
      return { code: 0, data: [
        { id: 'box-work', name: '工作' }, { id: 'box-tech', name: '技术' }, { id: 'box-read', name: '阅读' }, { id: 'box-diary', name: '日记' }, { id: 'box-life', name: '生活' },
      ] }
    }
    /* 文档统计：旭日图 / Top5 */
    if (/select box, hpath, sum\(length\) as words/.test(stmt)) {
      return { code: 0, data: [
        { box: 'box-work', hpath: '/工作/产品/卡片桌面', words: 182000 },
        { box: 'box-work', hpath: '/工作/需求', words: 121000 },
        { box: 'box-work', hpath: '/工作/复盘', words: 109000 },
        { box: 'box-tech', hpath: '/技术/性能', words: 148000 },
        { box: 'box-tech', hpath: '/技术/架构', words: 120000 },
        { box: 'box-read', hpath: '/阅读/方法', words: 132000 },
        { box: 'box-diary', hpath: '/日记/2026/11', words: 54000 },
        { box: 'box-life', hpath: '/生活/习惯', words: 24000 },
      ] }
    }
    if (/sum\(x.length\) as words/.test(stmt)) {
      return { code: 0, data: DOCS.slice(0, 5).map(d => ({ title: d.title, words: d.words })) }
    }
    /* 文档图形：点 / 边 */
    if (/select id, content as title, box from blocks where type = 'd' limit 240/.test(stmt)) {
      return { code: 0, data: DOCS.map(d => ({ id: d.id, title: d.title, box: d.box })) }
    }
    if (/from refs limit 800/.test(stmt)) {
      return { code: 0, data: [{ a: 'doc-1', b: 'doc-3' }, { a: 'doc-3', b: 'doc-5' }, { a: 'doc-4', b: 'doc-1' }, { a: 'doc-6', b: 'doc-3' }, { a: 'doc-7', b: 'doc-5' }] }
    }
    /* 日记卡 */
    if (/from attributes where type = 'b' and name = 'custom-dailynote-/.test(stmt)) {
      const now = new Date()
      const key = ymd(now)
      return { code: 0, data: stmt.includes(`custom-dailynote-${key}`) ? [{ id: 'daily-doc' }] : [] }
    }
    if (/from blocks where id = 'daily-doc'/.test(stmt)) return { code: 0, data: [{ title: iso(new Date()) }] }
    if (/root_id = 'daily-doc'/.test(stmt)) {
      if (/sum\(length\)/.test(stmt)) return { code: 0, data: [{ words: 486, blocks: 6 }] }
      if (/type = 'i'/.test(stmt)) return { code: 0, data: [{ id: 'todo-1', content: '[ ] 把卡片尺寸的联动改完' }, { id: 'todo-2', content: '[ ] 整理这周的截图' }] }
      return { code: 0, data: [
        { type: 'p', content: '上午把桌面的网格改小了一格，卡片终于能塞下两行正文了。' },
        { type: 'p', content: '下午拿日历卡和习惯卡对了一遍口径。' },
      ] }
    }
    if (/select box from attributes where name like 'custom-dailynote-%'/.test(stmt)) return { code: 0, data: [{ box: 'box-diary' }] }
    /* 最近文档 / 快捷打开 / 搜索 */
    if (/select id, content as title from blocks where type = 'd' order by updated desc/.test(stmt)) {
      return { code: 0, data: DOCS.map(d => ({ id: d.id, title: d.title })) }
    }
    if (/content like '%项目%'/.test(stmt)) return { code: 0, data: [] }
    if (/from blocks where content like/.test(stmt)) {
      if (stmt.includes("'卡片'")) {
        return { code: 0, data: [
          { id: 'b1', root_id: 'doc-1', content: '卡片桌面的信息密度：一格 27–36px 的取舍', hpath: '/产品/卡片桌面/信息密度', type: 'p' },
          { id: 'b2', root_id: 'doc-3', content: '卡片库只放一张卡的预览，点一次就上桌', hpath: '/产品/需求', type: 'p' },
          { id: 'b3', root_id: 'doc-7', content: '卡片不是「好看的格子」，而是每天要看一眼的东西', hpath: '/生活/习惯', type: 'p' },
        ] }
      }
      return { code: 0, data: [] }
    }
    /* 条件文档 */
    if (/length = 0/.test(stmt) || /tag like '%#%'/.test(stmt) || /join refs/.test(stmt) || /markdown like '%\[ \]%'/.test(stmt)) {
      return { code: 0, data: [{ id: 'doc-9', title: '很久没动的笔记：桌面卡片草图' }, { id: 'doc-10', title: '没有标签的笔记：灵感速记' }] }
    }
    if (/from blocks where type = 'd'/.test(stmt)) {
      return { code: 0, data: DOCS.slice(0, 6).map(d => ({ id: d.id, title: d.title })) }
    }
    /* 思源块卡 */
    if (/select content as c from blocks where id =/.test(stmt)) return { code: 0, data: [{ c: '把一页当成一块桌面：左边是时间，右边是卡片。' }] }
    return { code: 0, data: [] }
  }

  if (pathname === '/api/notebook/lsNotebooks') {
    return { code: 0, data: { notebooks: [
      { id: 'box-work', name: '工作', closed: false }, { id: 'box-tech', name: '技术', closed: false }, { id: 'box-read', name: '阅读', closed: false }, { id: 'box-diary', name: '日记', closed: false }, { id: 'box-life', name: '生活', closed: false },
    ] } }
  }
  return undefined
}

const only = process.argv[2] ? process.argv[2].split(',') : ALL
const results = []

for (const id of only) {
  const sizes = SIZES[id] || [[4, 4], [6, 6], [8, 6]]
  const cards = [{ uid: 'shot', cardId: id, w: sizes[1][0], h: sizes[1][1], x: 2, y: 2 }]
  const h = await openBrowser({
    viewport: { width: 1440, height: 1000 },
    storage: {
      'siyuan-sipage-petal:desk': { cards, known: ALL },
      'siyuan-sipage-petal:appearance': { cell: 36, motion: false, captions: true },
    },
    api: mockApi,
  })
  const { page, errors } = h
  try {
    await h.goto()
    await page.waitForSelector('.desk-root')
    await page.waitForTimeout(1200)
    await page.evaluate(() => { document.querySelector('.doc-demo')?.remove() })
    /* 验证页的 Protyle 是替身，会写一行「思源块预览请在思源中查看」；出图前藏掉 */
    await page.addStyleTag({ content: '.protyle-view > p{display:none!important}' })

    const frame = page.locator('.item .frame').first()
    const tags = []
    for (const [w, hh] of sizes) {
      await page.evaluate(([w, hh]) => {
        const c = globalThis.__sipageDesk.cards[0]
        c.w = w
        c.h = hh
      }, [w, hh])
      await page.waitForTimeout(320)
      const name = `${id}-${w}x${hh}.png`
      await frame.screenshot({ path: path.join(OUT, name) })
      tags.push(name)
    }

    /* 详情弹窗 */
    let detail = ''
    try {
      await page.evaluate(() => {
        const f = document.querySelector('.item .frame')
        f?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      })
      await page.waitForSelector('.desk-sheet', { timeout: 6000 })
      await page.waitForTimeout(900)
      detail = `${id}-detail.png`
      await page.locator('.desk-sheet').last().screenshot({ path: path.join(OUT, detail) })
      await page.keyboard.press('Escape')
      await page.waitForTimeout(200)
    } catch (e) {
      console.log(`  ! ${id} 弹窗失败: ${e.message.split('\n')[0]}`)
      detail = ''
    }
    results.push({ id, tags, detail, errors })
    console.log(`OK ${id} ${tags.join(',')} ${detail}`)
  } catch (e) {
    console.log(`FAIL ${id}: ${e.message.split('\n')[0]}`)
  } finally {
    await h.close()
  }
}

fs.writeFileSync(path.join(OUT, 'capture-report.json'), JSON.stringify(results, null, 2))
