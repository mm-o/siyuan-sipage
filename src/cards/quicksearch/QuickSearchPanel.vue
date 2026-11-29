<template>
  <div class="qsp desk-seq desk-panel-row">
    <section class="qsp-col desk-pane-col desk-pane is-left">
      <h4 class="qsp-sub desk-note">{{ t("card.quicksearch.recent") }}</h4>
      <ul class="qsp-recent desk-card-rows">
        <li
          v-for="word in state.recent"
          :key="word"
          class="qsp-word"
          @click="pickRecent(word)"
        >
          <span class="desk-ellipsis">{{ word }}</span>
          <History :size="12" :stroke-width="2" />
        </li>
        <li v-if="!state.recent.length" class="qsp-empty desk-empty is-tight" data-state="empty">
          <span>{{ t("card.quicksearch.recentEmpty") }}</span>
        </li>
      </ul>
      <GlassButton v-if="state.recent.length" text :icon="Trash2" :label="t('common.clear')" @click="clearRecent(state)" />
    </section>

    <section class="qsp-main desk-pane-main desk-pane is-right">
      <header class="qsp-head desk-stack">
        <GlassField
          v-model="keyword"
          class="qsp-input"
          :label="t('card.quicksearch.placeholder')"
          :placeholder="t('card.quicksearch.placeholder')"
          @keydown.down.prevent="move(1)"
          @keydown.up.prevent="move(-1)"
          @keydown.enter.prevent="commit"
          @keydown.esc.prevent="reset"
          @update:model-value="onInput"
        />
        <div class="qsp-modes">
          <button
            v-for="mode in MODES"
            :key="mode.id"
            class="qsp-mode"
            :class="{ 'is-on': state.mode === mode.id }"
            type="button"
            @click="pickMode(mode.id)"
          >
            {{ t(mode.label) }}
          </button>
        </div>
      </header>

      <div v-if="loading" class="qsp-state desk-card-body desk-empty is-tight" data-state="loading">
        <span>{{ t("card.quicksearch.loading") }}</span>
      </div>
      <div v-else-if="error" class="qsp-state desk-card-body desk-empty is-tight" data-state="error">
        <span>{{ t("card.quicksearch.error") }}</span>
      </div>
      <div v-else-if="!hits.length" class="qsp-state desk-card-body desk-empty is-tight" data-state="empty">
        <EmptyArt />
        <span>{{ keyword.trim() ? t("card.quicksearch.empty") : t("card.quicksearch.hint") }}</span>
      </div>
      <ul v-else class="qsp-list desk-seq">
        <li
          v-for="(hit, i) in hits"
          :key="hit.id"
          class="qsp-row desk-card-row"
          :class="{ 'is-on': i === cursor }"
          data-part="item"
          @click="open($event, hit)"
          @mouseenter="cursor = i"
        >
          <FileText class="qs-ic" :size="14" :stroke-width="2" />
          <span class="qs-text">
            <span class="qs-name desk-ellipsis">{{ hit.title }}</span>
            <span v-if="hit.snippet && hit.snippet !== hit.title" class="qs-snippet desk-ellipsis">{{ hit.snippet }}</span>
          </span>
          <span class="qs-path desk-ellipsis">{{ hit.path }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
/**
 * 快速搜索详情
 *
 * 左：最近搜索（点一下再搜一次）；右：搜索框 + 范围（全部/标题/内容）+ 结果列表。
 * 键盘与卡片一致：↑/↓ 选择、回车打开、Esc 清空。
 */
import { onBeforeUnmount, ref } from "vue"
import { FileText, History, Trash2 } from "lucide-vue-next"
import { EmptyArt, GlassButton, GlassField } from "@/ui/controls"
import { openDocRow } from "@/core/quickdocs"
import { t } from "@/core/i18n"
import { clearRecent, rememberKeyword, runSearch, searchOf, type SearchHit, type SearchMode } from "./quicksearch"
import "./QuickSearch.css"

const props = defineProps<{ mode?: string; uid?: string }>()

const MODES: { id: SearchMode; label: string }[] = [
  { id: "all", label: "card.quicksearch.modeAll" },
  { id: "title", label: "card.quicksearch.modeTitle" },
  { id: "content", label: "card.quicksearch.modeContent" },
]

const state = searchOf(props.uid || "quicksearch")
const keyword = ref("")
const hits = ref<SearchHit[]>([])
const cursor = ref(0)
const loading = ref(false)
const error = ref(false)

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
    const rows = await runSearch(keyword.value, state.mode, 30)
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
  if (hit) openDocRow(undefined, hit)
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

function pickRecent(word: string) {
  keyword.value = word
  onInput()
}

function pickMode(mode: SearchMode) {
  state.mode = mode
  if (keyword.value.trim()) {
    loading.value = true
    void search()
  }
}

onBeforeUnmount(() => window.clearTimeout(timer))
</script>
