<template>
  <div class="rc-card" :class="detail ? 'desk-pane is-solo' : isPill ? 'desk-card-bleed' : 'desk-card-col'" :data-mode="detail ? 'detail' : 'card'">
    <div v-if="!list.length" class="rc-empty desk-card-body desk-empty is-tight">
      <Clock :size="isPill ? 18 : 20" :stroke-width="1.6" />
      <span v-if="!isPill">{{ t("card.recent.noDoc") }}</span>
    </div>

    <!-- 小尺寸（2×2 ~ 4×3）：纯色大字徽章磁贴 -->
    <button
      v-else-if="!detail && isPill && hero"
      class="desk-doc-pill"
      data-tone="0"
      type="button"
      :title="hero.title"
      @click.stop="openDoc(hero.id)"
    ><span>{{ hero.title }}</span></button>

    <!-- 详情弹窗态：清爽双列现代文档卡片网格 -->
    <template v-else-if="detail">
      <header class="rc-detail-head">
        <b>{{ t("card.recent.title", { n: list.length }) }}</b>
      </header>
      <ul class="rc-detail-grid desk-list-reset desk-seq">
        <li v-for="(d, i) in list" :key="d.id">
          <button class="rc-tile" :class="{ 'is-latest': i === 0 }" type="button" @click="openDoc(d.id)">
            <div class="rc-tile-top">
              <span class="rc-ic"><FileText :size="14" :stroke-width="1.9" /></span>
              <span class="rc-tile-title desk-ellipsis">{{ d.title }}</span>
              <ArrowUpRight class="rc-go" :size="13" :stroke-width="1.8" aria-hidden="true" />
            </div>
            <div class="rc-tile-meta">
              <span v-if="d.notebook" class="rc-pill desk-ellipsis">{{ d.notebook }}</span>
              <span class="rc-meta-right desk-num">
                <span v-if="d.words">{{ t("common.words", { n: fmtWords(d.words) }) }}</span>
                <span>{{ d.updated }}</span>
              </span>
            </div>
          </button>
        </li>
      </ul>
    </template>

    <!-- 桌面卡片态：首篇聚焦卡 + 清爽时间线列表 -->
    <template v-else>
      <button v-if="hero" class="rc-hero" type="button" :title="hero.title" @click.stop="openDoc(hero.id)">
        <div class="rc-hero-top">
          <span class="rc-hero-dot" aria-hidden="true" />
          <span class="rc-hero-title desk-ellipsis">{{ hero.title }}</span>
          <ArrowUpRight class="rc-go" :size="13" :stroke-width="1.8" aria-hidden="true" />
        </div>
        <div class="rc-hero-meta">
          <span v-if="hero.notebook" class="rc-pill desk-ellipsis">{{ hero.notebook }}</span>
          <span class="rc-meta-right desk-num">
            <span v-if="hero.words">{{ t("common.words", { n: fmtWords(hero.words) }) }}</span>
            <span>{{ hero.updated }}</span>
          </span>
        </div>
      </button>

      <ul v-if="rest.length" class="rc-list desk-list-reset desk-seq">
        <li v-for="d in rest" :key="d.id">
          <button class="rc-row" type="button" :title="d.title" @click.stop="openDoc(d.id)">
            <FileText class="rc-row-ic" :size="13" :stroke-width="1.8" aria-hidden="true" />
            <span class="rc-row-title desk-ellipsis">{{ d.title }}</span>
            <span class="rc-row-time desk-num">{{ d.shortTime }}</span>
          </button>
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * 最近文档 —— 极简文档时间线
 * 真正按最近更新时间倒序排列：卡片态「首篇聚焦 + 清爽文档流」，弹窗态「现代双列文档卡片网格」。
 * 纯令牌驱动，彻底告别高饱和彩虹色块，原生适配三套材质与浅/深色主题。
 */
import { computed, onMounted, ref } from "vue"
import { ArrowUpRight, Clock, FileText } from "lucide-vue-next"
import { openDoc } from "@/core/quickdocs"
import { BODY_TYPES, post, sql } from "@/core/util"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; mode?: string }>()

interface Row {
  id: string
  title: string
  notebook?: string
  updated?: string
  shortTime?: string
  words?: number
}

const detail = computed(() => props.mode === "detail")
const isPill = computed(() => !detail.value && (props.w ?? 8) <= 3 && (props.h ?? 6) <= 3)
const list = ref<Row[]>([])
const hero = computed(() => list.value[0] ?? null)
const rest = computed(() => list.value.slice(1))

const fmtWords = (n = 0) => (n >= 10000 ? `${(n / 10000).toFixed(1)}万` : n >= 1000 ? `${(n / 1000).toFixed(1)}千` : String(n))

let notebookPromise: Promise<Map<string, string>> | null = null
function notebookNames() {
  notebookPromise ||= post<{ notebooks?: { id: string; name: string }[] }>("/api/notebook/lsNotebooks")
    .then((data) => new Map((data?.notebooks || []).map((n) => [n.id, n.name])))
    .catch(() => new Map<string, string>())
  return notebookPromise
}

async function load() {
  try {
    const want = detail.value ? 16 : 8
    const rows = await sql(
      `select b.id as id, b.content as title, b.box as box, b.updated as updated,
              coalesce(sum(x.length), 0) as words
         from blocks b left join blocks x on x.root_id = b.id and x.type in ${BODY_TYPES}
        where b.type = 'd'
        group by b.id
        order by b.updated desc
        limit ${want}`,
    ).catch(() => [])
    const names = await notebookNames()
    const fmtFull = (v: string) => (v.length >= 12 ? `${v.slice(4, 6)}-${v.slice(6, 8)} ${v.slice(8, 10)}:${v.slice(10, 12)}` : v)
    const fmtShort = (v: string) => (v.length >= 12 ? `${v.slice(4, 6)}/${v.slice(6, 8)}` : v)
    list.value = rows.map((r) => {
      const u = String(r.updated || "")
      return {
        id: String(r.id),
        title: String(r.title || t("core.doc.untitled")),
        notebook: names.get(String(r.box || "")) || "",
        updated: fmtFull(u),
        shortTime: fmtShort(u),
        words: Number(r.words) || 0,
      }
    })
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
.rc-card[data-mode="detail"] {
  display: flex;
  flex-direction: column;
  gap: var(--desk-detail-gap, 12px);
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: var(--desk-detail-pad, 20px);
}

.rc-empty {
  gap: 6px;
  color: var(--c-text-3);
}

/* ── 卡片态：首篇聚焦卡 ── */
.rc-hero {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: var(--c-radius-sm, 10px);
  background: color-mix(in srgb, var(--c-accent) 10%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-accent) 24%, transparent);
  color: var(--c-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background var(--desk-dur-fast) var(--desk-ease), box-shadow var(--desk-dur-fast) var(--desk-ease);
}

.rc-hero:hover {
  background: color-mix(in srgb, var(--c-accent) 15%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-accent) 40%, transparent);
}

.rc-hero-top {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.rc-hero-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--c-accent);
}

.rc-hero-title {
  flex: 1 1 auto;
  font-size: var(--desk-fs-body, 13px);
  font-weight: 600;
  line-height: 1.3;
}

.rc-hero-meta,
.rc-tile-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
  font-size: var(--desk-fs-caption, 11px);
  color: var(--c-text-3);
}

.rc-pill {
  flex: 0 1 auto;
  padding: 1px 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--c-text) 7%, transparent);
  color: var(--c-text-2);
  font-size: 10px;
}

.rc-meta-right {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

/* ── 卡片态：后续清爽文档流 ── */
.rc-list {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow-y: auto;
  scrollbar-width: none;
}
.rc-list::-webkit-scrollbar { display: none; }

.rc-row {
  display: flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  min-height: max(28px, var(--c-item-h));
  padding: 0 7px;
  border: 0;
  border-radius: var(--c-radius-sm, 8px);
  background: transparent;
  color: var(--c-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background var(--desk-dur-fast) var(--desk-ease);
}

.rc-row:hover {
  background: color-mix(in srgb, var(--c-text) 7%, transparent);
}

.rc-row-ic {
  flex: none;
  color: var(--c-text-3);
}

.rc-row:hover .rc-row-ic {
  color: var(--c-accent);
}

.rc-row-title {
  flex: 1 1 auto;
  font-size: var(--desk-fs-sm, 12px);
}

.rc-row-time {
  flex: none;
  font-size: 10.5px;
  color: var(--c-text-3);
}

/* ── 详情弹窗态：现代双列文档卡片网格 ── */
.rc-detail-head b {
  font-size: 14px;
  color: var(--c-text);
}

.rc-detail-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  align-content: start;
  gap: 10px;
  overflow-y: auto;
  scrollbar-width: none;
}
.rc-detail-grid::-webkit-scrollbar { display: none; }

.rc-tile {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  border: 0;
  border-radius: var(--c-radius-sm, 12px);
  background: color-mix(in srgb, var(--c-text) 4.5%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-border) 45%, transparent);
  color: var(--c-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background var(--desk-dur-fast) var(--desk-ease), box-shadow var(--desk-dur-fast) var(--desk-ease), transform var(--desk-dur-fast) var(--desk-ease);
}

.rc-tile.is-latest {
  background: color-mix(in srgb, var(--c-accent) 9%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-accent) 28%, transparent);
}

.rc-tile:hover {
  background: color-mix(in srgb, var(--c-accent) 12%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-accent) 42%, transparent);
  transform: translateY(-1px);
}

.rc-tile-top {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.rc-ic {
  flex: none;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--c-accent) 13%, transparent);
  color: var(--c-accent);
}

.rc-tile-title {
  flex: 1 1 auto;
  font-size: var(--desk-fs-body, 13.5px);
  font-weight: 600;
}

.rc-go {
  flex: none;
  color: var(--c-text-3);
  opacity: 0;
  transform: translateX(-2px);
  transition: opacity var(--desk-dur-fast) var(--desk-ease), transform var(--desk-dur-fast) var(--desk-ease);
}

.rc-hero:hover .rc-go,
.rc-tile:hover .rc-go {
  opacity: 0.9;
  color: var(--c-accent);
  transform: translateX(0);
}
</style>
