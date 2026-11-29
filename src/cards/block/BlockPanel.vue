<script setup lang="ts">
import { GlassButton, GlassField } from "@/ui/controls"
import { onBeforeUnmount, ref, watch } from "vue"
import { Check, Search } from "lucide-vue-next"
import { blockOf, blockTitle, setId } from "./block"
import { searchDocs, type PickDoc } from "@/core/quickdocs"
import { mountProtyle } from "./block"
import { t } from "@/core/i18n"
import "./BlockPanel.css"
/** 弹窗：上方输入/搜索，下方完整预览（预览区可滚动，所以内容能看全） */
const props = defineProps<{ mode?: string; uid?: string }>()

/* 详情跟着卡片实例走 */
const blockState = blockOf(props.uid || "block")
const draft = ref(blockState.id)
const keyword = ref("")
const hits = ref<PickDoc[]>([])
const host = ref<HTMLElement>()
let handle: { destroy: () => void } | null = null

let timer = 0

/** 唯一渲染入口：多源触发（挂载 / host 变化 / 全屏 / 选块）合并成一次，避免双层 Protyle */
function render() {
  if (timer) return
  timer = window.setTimeout(() => {
    timer = 0
    const el = host.value
    if (!el) return
    handle?.destroy?.()
    handle = null
    el.replaceChildren()
    if (!blockState.id) return
    handle = mountProtyle((window as any).siyuan?.ws?.app, el, blockState.id)
  }, 16)
}

async function apply() {
  const id = draft.value.trim()
  if (!id) return
  setId(blockState, id, await blockTitle(id).catch(() => ""))
  hits.value = []
  render()
}

async function search() {
  hits.value = await searchDocs(keyword.value).catch(() => [])
}

function pick(id: string, title: string) {
  draft.value = id
  setId(blockState, id, title)
  hits.value = []
  render()
}

watch(host, render, { flush: "post" })
onBeforeUnmount(() => {
  if (timer) window.clearTimeout(timer)
  handle?.destroy?.()
  handle = null
})
</script>

<template>
  <div class="bk-panel desk-seq">
    <section class="bk-top desk-pane is-mid">
      <form class="bk-row" @submit.prevent="apply">
        <GlassField v-model="draft" class="bk-input" :label="t('card.block.idLabel')" :placeholder="t('card.block.idPlaceholder')" />
        <GlassButton :icon="Check" :label="t('card.block.confirm')" @click="apply" />
      </form>
      <form class="bk-row" @submit.prevent="search">
        <GlassField v-model="keyword" class="bk-input" :label="t('card.block.searchLabel')" :placeholder="t('card.block.searchPlaceholder')" />
        <GlassButton :icon="Search" :label="t('common.search')" @click="search" />
      </form>
      <ul v-if="hits.length" class="bk-hits">
        <li v-for="d in hits" :key="d.id" class="bk-hit" @click="pick(d.id, d.title)">{{ d.title }}</li>
      </ul>
    </section>

    <section class="bk-preview desk-pane is-bottom">
      <div class="bk-scroll">
        <div ref="host" class="db-block" />
      </div>
      <p v-if="!blockState.id" class="bk-empty">{{ t("card.block.previewEmpty") }}</p>
    </section>
  </div>
</template>

