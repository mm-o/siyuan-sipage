<template>
  <div class="desk-photo-card shici" :class="[`is-${size}`, { 'desk-detail': isDetail, 'on-photo': isDetail }]">
    <!-- 背景：卡片与详情同一张（思源本地题头图，离线可用） -->
    <div class="desk-photo" :class="{ 'is-detail': isDetail }" :style="bgStyle" />

    <!-- 详情：玻璃面板 + 文字列 + 动作条（三张内容卡同一结构） -->
    <div v-if="isDetail" class="desk-detail-panel">
      <header class="head">
        <p class="desk-detail-quote title">{{ poem.title || t("common.loading") }}</p>
        <p class="desk-detail-meta">{{ byline }}</p>
      </header>

      <Chips v-model="tab" :options="TABS" tone="on-photo" class="tabs" />

      <div class="desk-detail-body">
        <template v-if="tab === 'content'">
          <div class="verse-lines desk-seq">
          <p v-for="(line, i) in contentLines" :key="i" class="verse">{{ line }}</p>
        </div>
        </template>
        <p v-else-if="tab === 'translate'" class="desk-detail-text">{{ poem.translate || t("card.shici.noTranslate") }}</p>
        <template v-else>
          <p class="desk-detail-text">{{ poem.annotation || poem.note || t("card.shici.noAnnotation") }}</p>
          <div v-if="poem.tags?.length" class="tags">
            <span v-for="tag in poem.tags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </template>
      </div>

      <div class="desk-detail-foot">
        <SeriesNav :series="series" />
        <div class="desk-fab" data-no-expand>
          <GlassButton :icon="copied ? Check : Copy" :label="t('card.shici.copyAll')" @click="copyPoem" />
          <GlassButton :icon="ImageIcon" :label="t('common.shuffleCover')" @click="series.shuffleCover" />
        </div>
      </div>
    </div>

    <!-- 卡片：标题 + 作者 + 前几行，垂直居中 -->
    <div v-else class="desk-photo-body">
      <header class="head">
        <p class="desk-photo-title title">{{ poem.title || t("common.loading") }}</p>
        <p v-if="byline" class="desk-photo-meta meta">{{ byline }}</p>
      </header>
      <p class="desk-photo-text lines desk-chars is-fast"><span v-for="(ch, i) in [...previewText]" :key="i" :style="{ '--i': i }">{{ ch }}</span></p>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 每日诗词
 *
 * 接口 `${API_BASE}/todayShici` 支持 ?date=YYYY-MM-DD，
 * 所以「上一首 / 下一首」= 前一天 / 后一天的诗，缓存后不重复请求。
 * 序列与背景由 core/daily 统一管理：卡片与详情永远同一首诗、同一张图。
 */
import { Chips, GlassButton, SeriesNav, copyText, photoBg } from "@/ui/controls"
import { computed, ref } from "vue"
import { Check, Copy, Image as ImageIcon } from "lucide-vue-next"
import { dailySeries } from "@/core/daily"
import { API_BASE } from "@/core/api"
import { pad } from "@/core/util"
import { t } from "@/core/i18n"
import "./ShiciCard.css"
const props = withDefaults(defineProps<{ size?: string; w?: number; h?: number; mode?: "card" | "detail" }>(), { size: "2x2", mode: "card" })

interface Poem {
  title: string
  author: string
  dynasty: string
  content: string
  translate: string
  annotation: string
  note?: string
  tags?: string[]
}

const API = `${API_BASE}/todayShici`
const TABS = [
  { label: t("card.shici.tabContent"), value: "content" },
  { label: t("card.shici.tabTranslate"), value: "translate" },
  { label: t("card.shici.tabNote"), value: "annotation" },
]

const series = dailySeries<Poem>("shici", {
  initial: { title: "", author: "", dynasty: "", content: "", translate: "", annotation: "" },
  load: async (offset) => {
    const date = new Date()
    date.setDate(date.getDate() + offset)
    try {
      const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
      const res = await fetch(`${API}?date=${day}`)
      const json = await res.json()
      const d = json?.data
      if (!d?.title) return null
      return {
        title: d.title,
        author: d.author || "",
        dynasty: d.dynasty || "",
        content: d.content || d.quotes || "",
        translate: d.translate || "",
        annotation: d.annotation || "",
        note: d.preface || "",
        tags: d.tags || [],
      }
    } catch {
      return null
    }
  },
})

const poem = series.item
const cover = series.cover
const tab = ref("content")
const copied = ref(false)

const size = computed(() => props.size)
const isDetail = computed(() => props.mode === "detail")
const bgStyle = computed(() => photoBg(cover.value))

const contentLines = computed(() => (poem.value.content || "").split("\n").filter(Boolean))
const previewText = computed(() => contentLines.value.join("\n"))
const byline = computed(() => [poem.value.dynasty, poem.value.author].filter(Boolean).join(" · "))

/** 复制全文（详情右下角玻璃按钮） */
async function copyPoem() {
  await copyText(`《${poem.value.title}》 ${byline.value}\n${poem.value.content}`)
  copied.value = true
  setTimeout(() => (copied.value = false), 1200)
}
</script>

