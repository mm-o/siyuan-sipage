<template>
  <div class="qp-card" :class="isSingle ? 'desk-card-bleed' : 'desk-card-col'">
    <div v-if="!docs.length" class="qp-empty desk-card-body desk-empty is-tight" data-state="empty">
      <Bookmark :size="20" :stroke-width="1.6" />
      <span>{{ t("card.quickopen.emptyAdded") }}</span>
    </div>

    <!-- 仅 1 篇文档：整卡作为纯色大字徽章，点击直达 -->
    <button
      v-else-if="isSingle"
      class="desk-doc-pill"
      :data-tone="tone"
      type="button"
      :title="docs[0].title"
      @click.stop="openDocRow($event, docs[0])"
    ><span>{{ docs[0].title }}</span></button>

    <!-- 多篇文档：算上间距每 2 格高精确排 1 篇，绝不显示半行；窄卡去图标支持 2 行换行 -->
    <ul v-else class="qp-grid desk-list-reset desk-seq" :class="{ 'is-two': twoCols, 'is-narrow': isNarrow }" :style="{ '--rows': rows }">
      <li v-for="(doc, i) in docs" :key="doc.id">
        <button class="qp-row" type="button" :title="doc.title" @click.stop="openDocRow($event, doc)">
          <span class="qp-badge" :data-tone="i % 5">
            <FileText :size="13" :stroke-width="1.9" />
          </span>
          <span class="qp-title desk-ellipsis">{{ doc.title }}</span>
          <ArrowUpRight class="qp-go" :size="13" :stroke-width="1.8" aria-hidden="true" />
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
/**
 * 快捷打开卡 —— 极简文档书签入口
 * 纯令牌驱动（自适应液态玻璃 / 思源原生 / Material 3 及浅深色）：
 * 常规/竖卡为清爽单列书签行，宽卡/大卡自动切换为双列文档磁贴。
 */
import { computed, watchEffect } from "vue"
import { ArrowUpRight, Bookmark, FileText } from "lucide-vue-next"
import { openDocRow, quickOf } from "@/core/quickdocs"
import { setCaption } from "@/core/store"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string }>()

const state = quickOf(props.uid || "quickopen")
const docs = computed(() => state.docs)
const isSingle = computed(() => docs.value.length === 1)
const isNarrow = computed(() => (props.w ?? 8) <= 4)
const twoCols = computed(() => (props.w ?? 8) >= 12)
const rows = computed(() => Math.max(1, Math.floor((props.h ?? 6) / 2)))
const tone = computed(() => Math.abs([...(docs.value[0]?.title || "")].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 5, 0)))
watchEffect(() => setCaption(props.uid || "quickopen", isSingle.value ? docs.value[0].title : ""))
</script>

<style scoped>
.qp-empty {
  gap: 6px;
  color: var(--c-text-3);
}

.qp-grid {
  --qp-gap: 6px;
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: calc((100% - (var(--rows, 3) - 1) * var(--qp-gap)) / var(--rows, 3));
  align-content: start;
  gap: var(--qp-gap);
  overflow-y: auto;
  scrollbar-width: none;
}
.qp-grid > li { min-height: 0; }
.qp-grid::-webkit-scrollbar { display: none; }

.qp-grid.is-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

/* 窄卡多文档：省去图标与右箭头，整行纯文字支持 2 行换行，看得清标题也绝不漏掉任一篇 */
.qp-grid.is-narrow .qp-badge,
.qp-grid.is-narrow .qp-go {
  display: none;
}
.qp-grid.is-narrow .qp-row {
  padding: 4px 7px;
}
.qp-grid.is-narrow .qp-title {
  white-space: normal;
  word-break: break-all;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  font-size: 11.5px;
  line-height: 1.25;
}

.qp-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: 4px 8px;
  border: 0;
  border-radius: var(--c-radius-sm, 10px);
  background: color-mix(in srgb, var(--c-text) 4.5%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-border) 38%, transparent);
  color: var(--c-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background var(--desk-dur-fast) var(--desk-ease), box-shadow var(--desk-dur-fast) var(--desk-ease), transform var(--desk-dur-fast) var(--desk-ease);
}

.qp-row:hover {
  background: color-mix(in srgb, var(--c-accent) 10%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c-accent) 32%, transparent);
  transform: translateY(-1px);
}

.qp-badge {
  flex: none;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--c-accent) 14%, transparent);
  color: var(--c-accent);
}
.qp-badge[data-tone="1"] {
  background: color-mix(in srgb, var(--fc-easy) 15%, transparent);
  color: var(--fc-easy);
}
.qp-badge[data-tone="2"] {
  background: color-mix(in srgb, var(--fc-hard) 15%, transparent);
  color: var(--fc-hard);
}
.qp-badge[data-tone="3"] {
  background: color-mix(in srgb, var(--fc-again) 14%, transparent);
  color: var(--fc-again);
}
.qp-badge[data-tone="4"] {
  background: color-mix(in srgb, var(--c-text) 10%, transparent);
  color: var(--c-text-2);
}

.qp-title {
  flex: 1 1 auto;
  font-size: var(--desk-fs-sm, 12.5px);
  font-weight: 500;
  line-height: 1.3;
}

.qp-go {
  flex: none;
  color: var(--c-text-3);
  opacity: 0;
  transform: translateX(-2px);
  transition: opacity var(--desk-dur-fast) var(--desk-ease), transform var(--desk-dur-fast) var(--desk-ease);
}

.qp-row:hover .qp-go {
  opacity: 0.9;
  color: var(--c-accent);
  transform: translateX(0);
}
</style>
