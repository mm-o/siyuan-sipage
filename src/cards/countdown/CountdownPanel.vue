<template>
  <div class="cd-panel desk-seq" :class="{ 'is-detail': narrowDetail }">
    <div class="cd-body">
      <!-- 左：分类 -->
      <aside class="cd-card cd-aside desk-pane is-left">
        <nav class="cd-nav">
          <button
            v-for="cat in CATEGORIES"
            :key="cat.id"
            class="cd-nav-btn"
            :class="{ 'is-active': category === cat.id }"
            type="button"
            @click="pickCategory(cat.id)"
          >
            <span class="cd-nav-icon" :style="{ color: cat.color || undefined }">
              <component :is="cat.icon" :size="19" :stroke-width="1.9" />
            </span>
            <span class="cd-nav-name">{{ cat.name }}</span>
            <span class="cd-nav-count">{{ counts[cat.id] ?? 0 }}</span>
          </button>
        </nav>
      </aside>

      <!-- 中：列表 -->
      <section class="cd-card cd-list desk-pane is-mid">
        <div class="cd-cat-chips">
          <button
            v-for="cat in CATEGORIES"
            :key="cat.id"
            class="cd-cat-chip"
            :class="{ 'is-active': category === cat.id }"
            type="button"
            @click="pickCategory(cat.id)"
          >
            <component :is="cat.icon" :size="14" :stroke-width="1.9" />
            {{ cat.name }}
            <em>{{ counts[cat.id] ?? 0 }}</em>
          </button>
        </div>

        <div class="cd-toolbar">
          <Segmented v-model="filter" :options="FILTERS" class="cd-time-tabs" />
          <GlassButton class="cd-primary" :icon="Plus" :label="t('card.countdown.new')" variant="primary" text @click="startCreate" />
        </div>

        <ul v-if="list.length" class="cd-scroll cd-items">
          <li
            v-for="(item, i) in list"
            :key="item.event.id"
            class="cd-item"
            :class="{ 'is-hero': i === 0, 'desk-content-surface': i !== 0, 'is-selected': item.event.id === selectedId }"
            :style="i === 0 ? { backgroundImage: coverStyleOf(item.event) } : undefined"
            @click="select(item.event.id)"
          >
            <template v-if="i === 0">
              <div class="cd-hero-inner">
                <p class="cd-hero-title">{{ item.event.title }}<span class="cd-hero-prefix">{{ item.prefix }}</span></p>
                <p class="cd-hero-days"><b>{{ item.value }}</b><em>{{ item.unit }}</em></p>
                <p class="cd-hero-date">{{ item.dateText }}</p>
              </div>
            </template>
            <template v-else>
              <span
                class="cd-tile"
                :style="{ background: softOf(categoryOf(item.event.category).color), color: categoryOf(item.event.category).color }"
              >
                <component :is="categoryOf(item.event.category).icon" :size="20" :stroke-width="1.9" />
              </span>
              <span class="cd-row-main">
                <span class="cd-row-title">{{ item.event.title }}</span>
                <span class="cd-row-date">{{ item.dateText }}</span>
              </span>
              <span class="cd-row-days">
                <em>{{ item.prefix }}</em><b>{{ item.value }}</b><em>{{ item.unit }}</em>
              </span>
              <ChevronRight class="cd-row-chevron" :size="15" :stroke-width="2" />
            </template>
          </li>
        </ul>

        <div v-else class="cd-empty">
          <div class="cd-empty-title desk-empty"><EmptyArt /><span>{{ t("card.countdown.empty") }}</span></div>
          <GlassButton class="cd-primary" :icon="Plus" :label="t('card.countdown.newFirst')" variant="primary" text @click="startCreate" />
        </div>
      </section>

      <!-- 右：详情 / 编辑 -->
      <aside class="cd-card cd-detail desk-pane is-right">
        <CountdownDetail
        :current="current"
        :editing="editing"
        v-model:draft="draft"
        :valid="valid"
        v-model:unit="unit"
        @save="save"
        @back="backToList"
        @cancel="cancelEdit"
        @edit="startEdit"
        @remove="removeSelected"
          @pin="togglePinned"
        />
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 倒数日详情（三栏，对齐 iTab 的 daysMatter）
 *
 * 左 200px「分类」竖栏（图标 + 名称 + 数量）｜中间自适应「列表」：分类胶囊（窄屏才显示）+ 时间段
 * 分段控件 + 新建按钮 + 主事件大卡 + 事件行｜右 300px「详情」：封面头 + 标题 + 大数字 + 日/周/月/年
 * 分段 + 目标日/重复/置顶 + 底部「编辑 / 删除」。
 *
 * 编辑不弹二级弹层：详情栏整块切成表单（标题 / 日期 / 分类胶囊 / 重复 / 置顶），保存后回到详情。
 * 数据全在 `core/store.ts` 的 `countdown` 里，这里只做筛选、排序、单位换算（`./countdown.ts`）。
 */
import { EmptyArt, GlassButton, Segmented } from "@/ui/controls"

import { computed, ref, watch } from "vue"
import { ChevronRight, Plus } from "lucide-vue-next"
import { t } from "@/core/i18n"
import {
  addCountdownEvent,
  countdown,
  removeCountdownEvent,
  updateCountdownEvent,
  type CountdownCategory,
} from "@/core/store"
import CountdownDetail from "./CountdownDetail.vue"
import {
  blankDraft,
  CATEGORIES,
  categoryCounts,
  categoryOf,
  coverStyleOf,
  draftValid,
  FILTERS,
  softOf,
  viewOf,
  visibleViews,
  type CountdownFilter,
  type CountdownUnit,
} from "./countdown"
import "./CountdownPanel.css"

/* ── 筛选与选择 ───────────────────────────────────────── */
const category = ref<"all" | CountdownCategory>("all")
const filter = ref<CountdownFilter>("all")
const selectedId = ref("")
const unit = ref<CountdownUnit>("day")

const counts = computed(() => categoryCounts(countdown.events))

/** 分类 + 时间段双重筛选后的列表（排序已在 countdown.ts 里统一） */
const list = computed(() => {
  const byCategory = category.value === "all" ? countdown.events : countdown.events.filter((e) => e.category === category.value)
  return visibleViews(byCategory, filter.value)
})

const current = computed(() => {
  const id = selectedId.value || list.value[0]?.event.id
  if (!id) return null
  const event = countdown.events.find((e) => e.id === id)
  return event ? viewOf(event, unit.value) : null
})

watch(
  () => list.value.map((v) => v.event.id).join(","),
  () => {
    if (!selectedId.value && list.value.length) selectedId.value = list.value[0].event.id
    if (selectedId.value && !list.value.some((v) => v.event.id === selectedId.value)) selectedId.value = list.value[0]?.event.id ?? ""
  },
  { immediate: true },
)

function pickCategory(id: "all" | CountdownCategory) {
  category.value = id
  selectedId.value = ""
  editing.value = false
}
function select(id: string) {
  selectedId.value = id
  editing.value = false
  narrowOpen.value = true
}

/* ── 新建 / 编辑 ──────────────────────────────────────── */
const editing = ref(false)
const editingId = ref("")
const draft = ref(blankDraft())

const valid = computed(() => draftValid(draft.value))

function startCreate() {
  editingId.value = ""
  draft.value = blankDraft(category.value === "all" ? "anniversary" : category.value)
  editing.value = true
  narrowOpen.value = true
}

function startEdit(id: string) {
  const event = countdown.events.find((e) => e.id === id)
  if (!event) return
  editingId.value = id
  draft.value = {
    title: event.title,
    date: event.date,
    category: event.category,
    repeat: event.repeat,
    lunar: !!event.lunar,
    pinned: event.pinned,
  }
  editing.value = true
}

function cancelEdit() {
  editing.value = false
  editingId.value = ""
}

function save() {
  if (!valid.value) return
  const payload = { ...draft.value, title: draft.value.title.trim() }
  if (editingId.value) {
    updateCountdownEvent(editingId.value, payload)
    selectedId.value = editingId.value
  } else {
    selectedId.value = addCountdownEvent(payload)
    category.value = "all"
    filter.value = "all"
  }
  editing.value = false
  editingId.value = ""
}

function togglePinned(id: string) {
  const event = countdown.events.find((e) => e.id === id)
  if (event) updateCountdownEvent(id, { pinned: !event.pinned })
}

function removeSelected() {
  const id = selectedId.value
  if (!id) return
  removeCountdownEvent(id)
  selectedId.value = ""
  if (editingId.value === id) cancelEdit()
}

/* ── 窄屏：详情盖在列表上（对齐 iTab 的 568px 行为） ──── */
const narrowOpen = ref(false)
const narrowDetail = computed(() => narrowOpen.value || editing.value)
function backToList() {
  narrowOpen.value = false
  cancelEdit()
}
</script>

