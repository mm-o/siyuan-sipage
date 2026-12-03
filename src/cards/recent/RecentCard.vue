<template>
  <div class="rc" :class="{ 'desk-pane is-solo': detail }" :data-mode="detail ? 'detail' : 'card'">
    <button
      v-for="(d, i) in cells"
      :key="i"
      class="rc-cell"
      :class="{ 'is-empty': !d, 'is-hero': d && i === 0 }"
      type="button"
      :style="{ '--h': hue(d ? d.id : String(i)), '--r': tilt(d ? d.id : String(i)) + 'deg' }"
      :title="d ? `${d.title}${d.notebook ? ' · ' + d.notebook : ''}${d.updated ? ' · ' + d.updated : ''}` : t('card.recent.noDoc')"
      @click="d && openDoc(d.id)"
    >
      <template v-if="d">
        <span class="rc-name">{{ d.title }}</span>
        <span v-if="detail && d.notebook" class="rc-pill">{{ d.notebook }}</span>
        <span v-if="detail" class="rc-foot">
          <span>{{ d.updated }}</span>
          <span v-if="d.words">{{ t("common.words", { n: fmtWords(d.words) }) }}</span>
        </span>
        <span v-else-if="d.words" class="rc-time">{{ t("common.words", { n: fmtWords(d.words) }) }}</span>
      </template>
      <span v-else class="rc-dash">—</span>
    </button>
  </div>
</template>

<script setup lang="ts">
/**
 * 最近文档 —— Bento 便当格：卡片 6 格、弹窗 13 格，格子按字数档位排大小。
 * 卡片与弹窗共用这一个组件（`mode="detail"` 时多带笔记本 / 时间 / 字数）。
 */
import { computed, onMounted, ref } from "vue"
import { openDoc } from "@/core/quickdocs"
import { BODY_TYPES, post, sql } from "@/core/util"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; mode?: string }>()

interface Row {
  id: string
  title: string
  notebook?: string
  updated?: string
  words?: number
}

const detail = computed(() => props.mode === "detail")
const list = ref<Row[]>([])
const cells = computed(() => Array.from({ length: detail.value ? 13 : 6 }, (_, i) => list.value[i]))

/** 按文档 id 取稳定色相：同一篇永远是同一个颜色 */
const hue = (seed: string) => {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360 // css-literal-ok
  return h
}
/** 同一个 hash 再给一个 ±0.6° 的倾角，格与格错开但不跳 */
const tilt = (seed: string) => ((hue(seed) % 5) - 2) * 0.28

/** 字数档位：短篇 / 中篇 / 长篇 / 巨幅 —— 跨档才换尺寸，同档内不互相压 */
const TIERS = [200, 2000, 20000]
const tierOf = (words = 0) => (words >= TIERS[2] ? 3 : words >= TIERS[1] ? 2 : words >= TIERS[0] ? 1 : 0)
/** 过千用「千/万」：几万字不会把格子撑爆 */
const fmtWords = (n = 0) => (n >= 10000 ? `${(n / 10000).toFixed(1)}万` : n >= 1000 ? `${(n / 1000).toFixed(1)}千` : String(n))

/* 笔记本名：官方接口，模块级缓存，整页只请求一次 */
let notebookPromise: Promise<Map<string, string>> | null = null
function notebookNames() {
  notebookPromise ||= post<{ notebooks?: { id: string; name: string }[] }>("/api/notebook/lsNotebooks")
    .then((data) => new Map((data?.notebooks || []).map((n) => [n.id, n.name])))
    .catch(() => new Map<string, string>())
  return notebookPromise
}

async function load() {
  try {
    const want = detail.value ? 13 : 6
    /* 一次查完：标题 + 笔记本 + 更新时间 + 字数（字数按思源口径只数正文块） */
    const rows = await sql(
      `select b.id as id, b.content as title, b.box as box, b.updated as updated,
              coalesce(sum(x.length), 0) as words
         from blocks b left join blocks x on x.root_id = b.id and x.type in ${BODY_TYPES}
        where b.type = 'd'
        group by b.id
        order by b.updated desc
        limit ${want + 8}`,
    ).catch(() => [])
    const names = await notebookNames()
    const fmt = (v: string) => (v.length >= 12 ? `${v.slice(4, 6)}-${v.slice(6, 8)} ${v.slice(8, 10)}:${v.slice(10, 12)}` : v)
    list.value = rows.slice(0, want).map((r) => ({
      id: String(r.id),
      title: String(r.title || t("core.doc.untitled")),
      notebook: names.get(String(r.box || "")) || "",
      updated: fmt(String(r.updated || "")),
      words: Number(r.words) || 0,
    }))
    /* 先按档位、再按字数：巨幅 → 长篇 → 中篇 → 短篇 */
    list.value.sort((a, b) => tierOf(b.words) - tierOf(a.words) || (b.words || 0) - (a.words || 0))
  } catch {
    list.value = []
  }
}

onMounted(async () => {
  await load()
  if (!list.value.length) window.setTimeout(load, 1200)
})
</script>

<style scoped>
.rc {
  display: grid;
  gap: 6px;
  width: 100%;
  height: 100%;
  padding: 6px;
  min-height: 0;
}
.rc[data-mode="card"] {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  grid-template-rows: repeat(3, minmax(0, 1fr));
}
/* 大小交织：3×2 主角 + 两张 3×1 + 三张 2×1 */
.rc[data-mode="card"] .rc-cell:nth-child(1) {
  grid-column: span 3;
  grid-row: span 2;
}
.rc[data-mode="card"] .rc-cell:nth-child(2),
.rc[data-mode="card"] .rc-cell:nth-child(3) {
  grid-column: span 3;
}
.rc[data-mode="card"] .rc-cell:nth-child(n + 4) {
  grid-column: span 2;
}

/* 弹窗：更疏，3×2 主角 + 2/3 交替 */
.rc[data-mode="detail"] {
  gap: var(--desk-detail-gap, 8px);
  padding: var(--desk-detail-pad, 20px);
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(4, minmax(0, 1fr));
  overflow: hidden;
}
.rc[data-mode="detail"] .rc-cell:nth-child(1) {
  grid-column: span 3;
  grid-row: span 2;
}
.rc[data-mode="detail"] .rc-cell:nth-child(2),
.rc[data-mode="detail"] .rc-cell:nth-child(4),
.rc[data-mode="detail"] .rc-cell:nth-child(n + 6) {
  grid-column: span 2;
}
.rc[data-mode="detail"] .rc-cell:nth-child(3),
.rc[data-mode="detail"] .rc-cell:nth-child(5) {
  grid-column: span 3;
}

.rc-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 7px 8px;
  min-width: 0;
  min-height: 0;
  border: 0;
  border-radius: 10px;
  color: var(--c-text);
  background: linear-gradient(155deg, hsl(var(--h) 86% 94%), hsl(var(--h) 76% 86%)); /* css-literal-ok */
  box-shadow: inset 0 0 0 1px hsl(var(--h) 70% 74% / 0.55); /* css-literal-ok */
  transform: rotate(var(--r, 0deg));
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform 0.18s ease,
    filter 0.18s ease,
    box-shadow 0.18s ease;
}
.rc-cell:hover {
  transform: rotate(var(--r, 0deg)) translateY(-2px) scale(1.02);
  filter: brightness(1.04) saturate(1.12);
  box-shadow:
    inset 0 0 0 1px hsl(var(--h) 72% 52%), /* css-literal-ok */
    var(--c-shadow);
}
.rc-cell:active {
  transform: rotate(var(--r, 0deg)) scale(0.985);
}
.rc-cell.is-hero {
  background: linear-gradient(155deg, hsl(var(--h) 88% 90%), hsl(var(--h) 74% 78%)); /* css-literal-ok */
}
.rc-cell.is-empty {
  align-items: center;
  justify-content: center;
  color: var(--c-text-3);
  background: color-mix(in srgb, var(--c-surface-solid) 34%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-border) 40%, transparent);
  cursor: default;
}

.rc-name {
  max-height: 100%;
  font-size: 10px;
  line-height: 1.32;
  font-weight: 700;
  overflow: hidden;
  word-break: break-word;
}
.rc-cell.is-hero .rc-name {
  font-size: 12px;
}
.rc-time,
.rc-foot {
  margin-top: auto;
  font-size: 7.5px;
  color: hsl(var(--h) 32% 40%); /* css-literal-ok */
  font-variant-numeric: tabular-nums;
}
.rc-foot {
  display: flex;
  gap: 8px;
  width: 100%;
}
.rc-pill {
  max-width: 100%;
  padding: 0 5px;
  border-radius: 999px;
  background: hsl(var(--h) 80% 96% / 0.9); /* css-literal-ok */
  color: hsl(var(--h) 55% 32%); /* css-literal-ok */
  font-size: 7.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.rc-dash {
  opacity: 0.5;
}

/* 弹窗里字更大、块更厚 */
.rc[data-mode="detail"] .rc-cell {
  gap: 5px;
  padding: 10px 12px;
  border-radius: 12px;
}
.rc[data-mode="detail"] .rc-name {
  font-size: 12px;
  line-height: 1.35;
}
.rc[data-mode="detail"] .rc-cell.is-hero .rc-name {
  font-size: 17px;
}
.rc[data-mode="detail"] .rc-time,
.rc[data-mode="detail"] .rc-foot,
.rc[data-mode="detail"] .rc-pill {
  font-size: 10px;
}
</style>
