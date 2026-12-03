/**
 * ⚠️ 非源码 / 不参与打包 —— 新增卡片自动上桌面（`pnpm check:browser`）
 *
 * 断言：
 *   1. 老桌面（没有 known）启动后，新版本里的卡片会被自动补到桌面；
 *   2. `known` 落盘后再次启动不会重复添加；
 *   3. 用户删掉的卡（在 known 里、但桌面上没有）不会被加回来。
 */
import assert from 'node:assert/strict'
import { openBrowser } from './browser.mjs'

const ids = ['clock', 'calendar', 'daily', 'memo', 'quicksearch', 'condition', 'pomodoro', 'heatmap']
const desk = (cards, known) => ({ 'siyuan-sipage-petal:desk': known ? { cards, known } : { cards } })

const count = (page) => page.locator('.desk-root .item:not(.is-panel)').count()

/* 1) 老桌面：只有一张卡、没有 known → 其余卡自动补上 */
{
  const h = await openBrowser({ storage: desk([{ uid: 'clock-1', cardId: 'clock', w: 6, h: 6, x: 0, y: 0 }]), seedKnown: false })
  try {
    await h.goto()
    await h.page.waitForSelector('.desk-root')
    await h.page.waitForTimeout(800)
    const n = await count(h.page)
    const stored = await h.page.evaluate(() => JSON.parse(localStorage.getItem('siyuan-sipage-petal:desk') || '{}'))
    console.log('老桌面补卡:', n, '| known:', stored.known?.length)
    assert.ok(n >= 19, '新版本里的卡片应自动补到桌面')
    assert.ok((stored.known?.length ?? 0) >= 19, 'known 应记录已认领的卡片')

    /* 2) 再启动一次：不会重复添加 */
    await h.page.reload()
    await h.page.waitForSelector('.desk-root')
    await h.page.waitForTimeout(800)
    const again = await count(h.page)
    console.log('二次启动卡片数:', again)
    assert.equal(again, n, '二次启动不应重复补卡')
  } finally {
    await h.close()
  }
}

/* 3) 用户删掉的卡（known 里有、桌面没有）不会被加回来 */
{
  const known = ['clock', ...ids]
  const h = await openBrowser({ storage: desk([{ uid: 'clock-1', cardId: 'clock', w: 6, h: 6, x: 0, y: 0 }], known), seedKnown: false })
  try {
    await h.goto()
    await h.page.waitForSelector('.desk-root')
    await h.page.waitForTimeout(700)
    const hasMemo = await h.page.locator('.mm-card').count()
    console.log('被删掉的备忘卡是否复活:', hasMemo)
    assert.equal(hasMemo, 0, 'known 里有的卡不应被重新加回来')
  } finally {
    await h.close()
  }
}

console.log('OK 新增卡片自动上桌面：老桌面补齐、二次启动不重复、删掉的不会复活')
