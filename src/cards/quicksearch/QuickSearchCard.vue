<template>
  <div class="qs-card desk-card-col">
    <!-- 输入区自己吃掉点击：点输入框只聚焦，不会打开详情（和快速记录一致） -->
    <div class="qs-search desk-inline" @click.stop @pointerdown.stop>
      <GlassField
        v-model="keyword"
        class="qs-input"
        :label="t('card.quicksearch.placeholder')"
        :placeholder="t('card.quicksearch.placeholder')"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="commit"
        @keydown.esc.prevent="reset"
        @update:model-value="onInput"
      />
      <span class="qs-count desk-card-count">{{ status }}</span>
    </div>

    <div v-if="loading" class="qs-state desk-card-body desk-empty is-tight" data-state="loading">
      <span>{{ t("card.quicksearch.loading") }}</span>
    </div>
    <div v-else-if="error" class="qs-state desk-card-body desk-empty is-tight" data-state="error">
      <span>{{ t("card.quicksearch.error") }}</span>
    </div>
    <div v-else-if="!hits.length" class="qs-state desk-card-body desk-empty is-tight" data-state="empty">
      <EmptyArt />
      <span>{{ keyword.trim() ? t("card.quicksearch.empty") : t("card.quicksearch.hint") }}</span>
    </div>
    <ul v-else class="qs-list desk-card-rows">
      <li
        v-for="(hit, i) in hits"
        :key="hit.id"
        class="qs-row desk-card-row"
        :class="{ 'is-on': i === cursor }"
        data-part="item"
        @click="open($event, hit)"
        @mouseenter="cursor = i"
      >
        <span class="qs-ic"><FileText :size="13" :stroke-width="2" /></span>
        <span class="qs-text">
          <span class="qs-name desk-ellipsis">{{ hit.title }}</span>
          <span v-if="hit.snippet && hit.snippet !== hit.title" class="qs-snippet desk-ellipsis">{{ hit.snippet }}</span>
        </span>
        <span class="qs-path desk-ellipsis">{{ hit.path }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 快速搜索卡（桌面）
 *
 * 输入即搜（200ms 防抖），行内结果 = 标题 + 命中片段 + 文档路径；
 * ↑/↓ 选择、回车打开第一条、Esc 清空。只读查询，不写任何数据。
 */
import { computed, onBeforeUnmount, ref, watch } from "vue"
import { FileText } from "lucide-vue-next"
import { EmptyArt, GlassField } from "@/ui/controls"
import { openDocRow } from "@/core/quickdocs"
import { t } from "@/core/i18n"
import { rememberKeyword, runSearch, searchOf, type SearchHit } from "./quicksearch"
import "./QuickSearch.css"

const props = defineProps<{ size?: string; w?: number; h?: number; uid?: string }>()

const state = searchOf(props.uid || "quicksearch")
const keyword = ref("")
const hits = ref<SearchHit[]>([])
const cursor = ref(0)
const loading = ref(false)
const error = ref(false)

const status = computed(() => (loading.value ? t("card.quicksearch.loading") : t("card.quicksearch.count", { n: hits.value.length })))

let timer = 0
let seq = 0
function onInput() {
  window.clearTimeout(timer)
  error.value = false
  if (!keyword.value.trim()) {
    hits.value = []
    loading.value = false
    return
  }
  loading.value = true
  timer = window.setTimeout(() => void search(), 200)
}

async function search() {
  const mine = ++seq
  try {
    const rows = await runSearch(keyword.value, state.mode, Math.max(4, (props.h ?? 3) * 2))
    if (mine !== seq) return
    hits.value = rows
    cursor.value = 0
    if (rows.length) rememberKeyword(state, keyword.value)
  } catch {
    if (mine !== seq) return
    hits.value = []
    error.value = true
  } finally {
    if (mine === seq) loading.value = false
  }
}

function move(step: number) {
  if (!hits.value.length) return
  cursor.value = (cursor.value + step + hits.value.length) % hits.value.length
}

function commit() {
  const hit = hits.value[cursor.value]
  if (hit) open(undefined, hit)
  else if (keyword.value.trim()) void search()
}

function open(e: Event | undefined, hit: SearchHit) {
  e?.stopPropagation()
  openDocRow(e, hit)
}

function reset() {
  keyword.value = ""
  hits.value = []
  error.value = false
}

/* 换个实例/换范围时重新查一次 */
watch(() => state.mode, () => void search())
onBeforeUnmount(() => window.clearTimeout(timer))

</script>
