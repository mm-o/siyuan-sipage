<template>
  <div class="qp-card desk-card-col" :data-layout="activeLayout">
    <div v-if="!docs.length" class="qp-empty desk-card-body desk-empty is-tight" data-state="empty">
      <Bookmark :size="20" :stroke-width="1.6" />
      <span>{{ t("card.quickopen.emptyAdded") }}</span>
    </div>

    <ul v-else class="qp-grid desk-list-reset desk-seq" :class="{ 'is-two': twoCols }">
      <li v-for="(doc, i) in docs" :key="doc.id">
        <button class="qp-row" type="button" :title="doc.title" @click="openDocRow($event, doc)">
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
import { computed } from "vue"
import { ArrowUpRight, Bookmark, FileText } from "lucide-vue-next"
import { openDocRow, quickOf } from "@/core/quickdocs"
import { getCard } from "@/core/registry"
import { resolveLayout } from "@/core/sizing"
import { t } from "@/core/i18n"

const props = defineProps<{ size?: string; w?: number; h?: number; layout?: string; uid?: string }>()

const state = quickOf(props.uid || "quickopen")
const activeLayout = computed(() => props.layout || resolveLayout(getCard("quickopen")?.sizing, props.w ?? 8, props.h ?? 6))
const twoCols = computed(() => (props.w ?? 8) >= 12)
const docs = computed(() => state.docs)
</script>

<style scoped>
.qp-empty {
  gap: 6px;
  color: var(--c-text-3);
}

.qp-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 4px;
  overflow-y: auto;
  scrollbar-width: none;
}
.qp-grid::-webkit-scrollbar { display: none; }

.qp-grid.is-two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.qp-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: max(30px, var(--c-item-h));
  padding: 5px 8px;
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
