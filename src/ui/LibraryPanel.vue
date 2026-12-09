<template>
  <section class="lib desk-set-page">
    <div class="lib-head">
      <h2 class="desk-set-h2">{{ t('common.cardLibrary') }}</h2>
      <div class="lib-acts">
        <GlassButton text :icon="Plus" :label="t('ui.lib.addAll')" :disabled="!missing.length" @click="addAll" />
        <GlassButton text variant="danger" :icon="Trash2" :label="t('ui.lib.clearAll')" :disabled="!placedTotal" @click="clearAll" />
      </div>
    </div>
    <p class="desk-set-p">{{ t('ui.lib.intro') }}</p>

    <div v-for="group in groups" :key="group.key" class="lib-group">
      <h3 class="lib-group-title">{{ group.label }}</h3>
      <ul class="lib-list">
        <li v-for="def in group.cards" :key="def.id">
          <div
            class="lib-row"
            :class="{ 'is-active': def.id === selected }"
            role="button"
            tabindex="0"
            @click="emit('select', def.id)"
            @keydown.enter.space.prevent="emit('select', def.id)"
          >
            <span class="lib-icon"><component :is="def.icon" :size="16" :stroke-width="1.7" /></span>
            <span class="lib-main">
              <b>{{ def.name }}</b>
              <small>{{ def.desc }}</small>
            </span>
            <span v-if="def.writable" class="lib-write">{{ t('ui.lib.writable') }}</span>
            <span class="lib-step" @click.stop>
              <GlassButton v-if="countOnDesk(def.id)" :icon="Minus" variant="danger" :label="t('common.remove')" @click="removeOne(def.id)" />
              <span v-if="countOnDesk(def.id)" class="lib-count desk-badge is-on">{{ countOnDesk(def.id) }}</span>
              <GlassButton :icon="Plus" :label="t('common.add')" @click="addToDesk(def.id, defaultDims(def.sizing))" />
            </span>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
/**
 * 卡片库（设置第三栏的中间列表）
 *
 * 点行预览，行尾常驻 - / 数量 / + 步进器可连续增删，顶部一键添加未放卡片或清空桌面。
 */
import { computed } from "vue"
import { Minus, Plus, Trash2 } from "lucide-vue-next"
import { CARD_CATEGORIES, CARDS } from "@/core/registry"
import { defaultDims } from "@/core/sizing"
import { addBatchToDesk, addToDesk, clearDeskCards, countOnDesk, desk, removeFromDesk } from "@/core/store"
import { t } from "@/core/i18n"
import { GlassButton, toast } from "./controls"

defineProps<{ selected: string }>()
const emit = defineEmits<{ select: [string] }>()

const groups = computed(() =>
  CARD_CATEGORIES
    .map((key) => ({ key, label: t(`ui.lib.group.${key}`), cards: CARDS.filter((c) => c.category === key) }))
    .filter((group) => group.cards.length > 0),
)

const placedTotal = computed(() => desk.cards.filter((c) => !c.cardId.startsWith("@")).length)
const missing = computed(() => CARDS.filter((c) => countOnDesk(c.id) === 0))

function removeOne(id: string) {
  const hit = [...desk.cards].reverse().find((c) => c.cardId === id)
  if (hit) removeFromDesk(hit.uid)
}

function addAll() {
  const n = addBatchToDesk(missing.value.map((c) => ({ cardId: c.id, dims: defaultDims(c.sizing) })))
  if (n) toast(t("ui.lib.batchAdded", { n }), 1800)
}

function clearAll() {
  const n = clearDeskCards()
  if (n) toast(t("ui.lib.batchRemoved", { n }), 1800)
}
</script>

<style scoped>
.lib-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--desk-sp-2);
}

.lib-acts {
  display: flex;
  align-items: center;
  gap: var(--desk-sp-1h);
  flex: none;
}

.lib-group + .lib-group {
  margin-top: var(--desk-sp-3);
}

.lib-group-title {
  margin: var(--desk-sp-2) 0 var(--desk-sp-1);
  font-size: var(--desk-fs-caption);
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--desk-text-3);
}

.lib-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.lib-row {
  display: flex;
  align-items: center;
  gap: var(--desk-sp-2h);
  width: 100%;
  min-height: 44px;
  padding: var(--desk-sp-0) var(--desk-sp-2);
  border: 0;
  text-align: left;
  cursor: pointer;
}

.lib-icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: var(--desk-r-sm);
  background: color-mix(in srgb, var(--desk-text) 7%, transparent);
  color: var(--desk-text-2);
}

.lib-row.is-active .lib-icon {
  color: var(--desk-accent);
}

.lib-main {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
}

.lib-main b {
  font-size: var(--desk-fs-body);
  font-weight: 500;
}

.lib-main small {
  overflow: hidden;
  font-size: var(--desk-fs-caption);
  color: var(--desk-text-3);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lib-write {
  flex: none;
  padding: 1px 6px;
  border-radius: var(--desk-r-pill);
  background: color-mix(in srgb, var(--desk-accent) 14%, transparent);
  color: var(--desk-accent);
  font-size: var(--desk-fs-caption);
  line-height: 1.5;
}

.lib-step {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
}

.lib-count {
  min-width: 20px;
  text-align: center;
}
</style>
