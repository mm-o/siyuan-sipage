<template>
  <div ref="rootRef" class="desk-root" :class="{ 'is-arrange': arranging, 'is-manipulating': !!drag, 'is-theme': isTheme }" @contextmenu.prevent="deskMenu">
    <!-- 壁纸（桌面窗口层，不随滚动条变化）：跟随思源时整层不画，直接透出思源背景 -->
    <div v-if="!isTheme && !appWall" class="desk-wallpaper" :style="wallpaperStyle" />
    <div v-if="!isTheme && !appWall" class="desk-wallpaper-mask" :style="maskStyle" />
    <div class="arrange-veil" aria-hidden="true" />

    <!-- 唯一画布：卡片 / 时钟 / 工具组同坐标系 -->
    <div ref="scrollRef" class="desk-scroll">
      <div class="desk-canvas" :style="canvasStyle">
        <Transition name="desk-fade">
          <div v-if="arranging" class="gridlines" :style="{ '--arrange-unit': `${grid.unit}px` }" aria-hidden="true" />
        </Transition>
        <div v-if="drag" class="arrange-origin" :style="originStyle" aria-hidden="true" />

        <div
          v-for="(inst, i) in desk.cards"
          :key="inst.uid"
          class="item"
          :class="{ 'desk-enter': enterOn && !arranging, 'is-panel': panel(inst), 'is-dragging': drag?.index === i }"
          :style="itemStyle(inst)"
          :tabindex="arranging ? 0 : undefined"
          :role="arranging ? 'group' : undefined"
          :aria-label="arranging ? t('ui.desk.arrangeItemAria', { name: itemName(inst), w: inst.w, h: inst.h }) : undefined"
          @keydown="arrangeKey(i, $event)"
          @pointerdown="grab(i, $event)"
          @pointermove="onMove"
          @pointerup="endMove"
          @pointercancel="endMove"
        >
          <!-- 面板：时钟 / 工具组 -->
          <template v-if="panel(inst)">
            <DeskClock v-if="inst.cardId === PANEL_CLOCK" />
            <div v-else class="tools">
              <button
                class="brand gb on-photo"
                type="button"
                :aria-label="t('common.settings')"
                @pointerdown.stop
                @click.stop="openSettings('wallpaper', $event)"
              >
                <span class="gb-lens" aria-hidden="true" />
                <svg viewBox="0 0 32 32" width="26" height="26"><use xlink:href="#iconSiPage" /></svg>
              </button>
              <div class="actions">
                <GlassButton :icon="Settings" :label="t('common.settings')" tone="photo" @pointerdown.stop @click.stop="openSettings('wallpaper', $event)" />
                <GlassButton :icon="Plus" :label="t('ui.desk.addCard')" tone="photo" @pointerdown.stop @click.stop="openSettings('library', $event)" />
                <GlassButton :icon="arranging ? Check : LayoutGrid" :label="arranging ? t('ui.desk.finishArrange') : t('ui.desk.arrangeDesk')" tone="photo" @pointerdown.stop @click.stop="toggle()" />
              </div>
            </div>
          </template>

          <!-- 普通卡片 -->
          <CardFrame
            v-else
            :inert="arranging || undefined"
            :card-id="inst.cardId"
            :label="inst.label || ''"
            @rename="startRename(inst)"
            @resize="(w, h) => resizeCard(inst, w, h)"
            @arrange="() => { if (!arranging) toggle() }"
            :w="inst.w"
            :h="inst.h"
            @expand="(r) => expand(inst, r)"
            @remove="removeFromDesk(inst.uid)"
            @refresh="refreshKey++"
          >
            <CardBoundary>
              <component :is="cardOf(inst.cardId)" :key="refreshKey" :size="label(inst)" :w="inst.w" :h="inst.h" :layout="layoutOf(inst)" :uid="inst.uid" />
            </CardBoundary>
          </CardFrame>

          <!-- 四边缩放：只在整理模式出现。到边界的手柄只变淡（仍可抓着往回收），夹取在 arrange.ts 里做 -->
          <template v-if="arranging && inst.cardId !== PANEL_TOOLS">
            <GlassButton
              v-for="e in EDGES"
              :key="e.id"
              :icon="e.icon"
              :class="['edge', `is-${e.id}`, { 'is-off': !canResize(inst, e.id) }]"
              :label="t('ui.desk.resizeEdgeAria', { name: itemName(inst), edge: e.label })"
              @pointerdown.stop="grab(i, $event, e.id)"
              @pointermove.stop="onMove"
              @pointerup.stop="endMove"
              @pointercancel.stop="endMove"
              @keydown.stop="resizeKey(i, e.id, $event)"
            />
            <span class="handle" aria-hidden="true"><Move :size="16" :stroke-width="1.8" /></span>
          </template>
          <span v-if="arranging" class="arrange-caption" aria-hidden="true">{{ itemName(inst) }}<span>{{ inst.w }} × {{ inst.h }}</span></span>
        </div>

        <!-- 卡片标题：浮在卡片下方（不参与布局、不改卡片尺寸；点击可打开详情弹窗） -->
        <div v-if="a.cardCaptions || renameUid" class="desk-caption-layer">
          <span
            v-for="inst in captionCards"
            :key="inst.uid"
            class="desk-item-caption"
            :class="{ 'is-clickable': !arranging && renameUid !== inst.uid }"
            :data-uid="inst.uid"
            :role="!arranging && renameUid !== inst.uid ? 'button' : undefined"
            :style="captionStyle(inst)"
            v-show="a.cardCaptions || renameUid === inst.uid"
            @click.stop="openFromCaption(inst, $event)"
          >
            <input
              v-if="renameUid === inst.uid"
              v-model="renameDraft"
              class="desk-caption-input"
              :aria-label="t('common.rename')"
              @pointerdown.stop
              @click.stop
              @keydown.enter.stop.prevent="commitRename"
              @keydown.esc.stop="renameUid = ''"
              @blur="commitRename"
            />
            <template v-else>
              <b class="desk-caption-name">{{ itemName(inst) }}</b>
              <span v-if="captions[inst.uid]" class="desk-caption-note">{{ captions[inst.uid] }}</span>
            </template>
          </span>
        </div>
      </div>

      <div v-if="!cardCount" class="empty">
        <p>{{ t('ui.desk.empty') }}</p>
        <GlassButton text variant="primary" :icon="Plus" :label="t('ui.desk.addFirstCard')" @click="openSettings('library', $event)" />
      </div>
    </div>

    <Transition name="arrange-bar">
      <div v-if="arranging" class="arrange-toolbar" role="toolbar" :aria-label="t('ui.desk.arrangeDesk')" @pointerdown.stop @contextmenu.stop.prevent>
        <div class="arrange-toolbar-info">
          <LayoutGrid :size="18" :stroke-width="1.8" aria-hidden="true" />
          <div>
            <strong>{{ t('ui.desk.arrangeDesk') }}<span class="arrange-count">{{ t('ui.desk.cardCount', { n: cardCount }) }}</span></strong>
            <span class="arrange-hint" role="status" aria-live="polite">{{ arrangeHint }}</span>
          </div>
        </div>
        <div class="arrange-toolbar-actions">
          <GlassButton class="arrange-action" text :icon="LayoutGrid" :label="t('ui.desk.tidy')" :disabled="!!drag" @click="tidyDesk" />
          <GlassButton class="arrange-action" text variant="primary" :icon="Check" :label="t('common.done')" @click="toggle(false)" />
        </div>
      </div>
    </Transition>

    <!-- 全屏 -->
    <Teleport v-if="full.open" to="body">
      <div class="desk-full">
        <div class="desk-full-inner" :data-card="full.cardId" data-view="detail"><component :is="cardOf(full.cardId!)" :size="full.size" :uid="full.uid" /></div>
        <GlassButton class="desk-full-close" :icon="Minimize2" :label="t('common.exitFullscreen')" @click="full.open = false" />
      </div>
    </Teleport>

    <!-- 详情：每张卡一个弹窗；钉住的留在原地，可以同时钉住多个 -->
    <Sheet
      v-for="s in sheets"
      :key="s.key"
      v-model:open="s.open"
      v-model:pinned="s.pinned"
      :origin="s.origin"
      :title="titleOf(s)"
      :icon="defOf(s)?.icon"
      :width="sizeOf(s)?.width || 'min(760px, 86vw)'"
      :height="sizeOf(s)?.height || 'min(560px, 78vh)'"
    >
      <template #actions>
        <GlassButton :icon="Maximize2" :label="t('common.fullscreen')" @click="fullFromDetail(s)" />
      </template>
      <div v-if="s.open" class="desk-expanded desk-enter" :class="{ 'desk-pane is-solo': !defOf(s)?.detail }" :data-card="s.cardId" data-view="detail">
        <component :is="defOf(s)?.detail || defOf(s)?.component" :key="`${s.key}-${s.cardId}`" mode="detail" :uid="s.uid" />
      </div>
    </Sheet>

    <SettingsSheet v-model:open="settingsOpen" :tab="settingsTab" :origin="settingsOrigin" />
  </div>
</template>

<script setup lang="ts">
import { GlassButton, toast } from "@/ui/controls"
import { computed, onBeforeUnmount, onMounted, provide, reactive, ref, watch, nextTick } from "vue"
import { appearance, detailRequest, renameCard, stateOf } from "@/core/store"
import { t } from "@/core/i18n"
import { syncDeskStyle } from "@/ui/style"
import { Check, LayoutGrid, Maximize2, Minimize2, Move, MoveHorizontal, MoveVertical, Plus, Settings } from "lucide-vue-next"
import { Menu } from "siyuan"
import { getCard, type CardSize } from "@/core/registry"
import { boundsOf, matchPreset, resolveLayout } from "@/core/sizing"
import { PANEL_CLOCK, PANEL_TOOLS, captions, desk, favoriteWallpaper, flowDesk, removeFromDesk, setDeskDims, setRuntimeCols, wallpaper } from "@/core/store"
import { wallpaperBg } from "@/core/image"
import { useDeskGrid, normalizeSizes, sizingOf } from "./arrange"
import DeskClock from "./DeskClock.vue"
import CardFrame from "./CardFrame.vue"
import { observeSize } from "@/ui/observe"
import { VISIBLE_KEY } from "@/ui/visible"
import CardBoundary from "./CardBoundary.vue"
import Sheet from "./Sheet.vue"
import SettingsSheet from "./SettingsSheet.vue"

/** 四条边：图标与文案在同一张表里（都是 Move 家族，和中心手柄一致） */
const EDGES = [
  { id: "n", icon: MoveVertical, label: t("ui.desk.edgeTop") },
  { id: "s", icon: MoveVertical, label: t("ui.desk.edgeBottom") },
  { id: "e", icon: MoveHorizontal, label: t("ui.desk.edgeRight") },
  { id: "w", icon: MoveHorizontal, label: t("ui.desk.edgeLeft") },
] as const

/* 壁纸：跟随思源时整层不画（背景交给 CSS 变量），图片/纯色才需要这一层 */
const isTheme = computed(() => wallpaper.type === "theme")
const wallpaperStyle = computed(() => ({
  ...wallpaperBg(wallpaper),
  filter: wallpaper.blur ? `blur(${wallpaper.blur}px)` : undefined,
  transform: wallpaper.blur ? "scale(1.04)" : undefined,
}))
const maskStyle = computed(() => ({ background: `rgba(4, 8, 16, ${wallpaper.mask})` }))
/** 壁纸范围选了「整个应用」：全窗口那层已经在画，页签这层让开，避免两张图错位留缝 */
const appWall = computed(() => wallpaper.scope === "app" && wallpaper.type !== "theme")

/* 网格 */
const rootRef = ref<HTMLElement>()
const a = appearance
const scrollRef = ref<HTMLElement>()
const viewport = ref(0)
/** 入场动效开关：失活一帧再激活 = 重放动画 */
const enterOn = ref(false)
let enterRaf = 0
function replayEnter() {
  enterOn.value = false
  cancelAnimationFrame(enterRaf)
  enterRaf = requestAnimationFrame(() => {
    enterRaf = requestAnimationFrame(() => (enterOn.value = true))
  })
}
const { arranging, grid, projected, drag, grab, onMove, endMove, toggle, arrangeKey, resizeKey } = useDeskGrid(viewport)

/* 底部多留一屏：滚到底不会贴住最后一张卡 */
const canvasStyle = computed(() => ({
  width: `${grid.value.width}px`,
  height: `${grid.value.height + grid.value.unit * 6}px`,
}))
const panel = (c: { cardId: string }) => c.cardId.startsWith("@")
const captionCards = computed(() => desk.cards.filter((c) => !panel(c)))
/* 改名：输入框就地落在卡片下面那行标题的原位 */
const renameUid = ref("")
const renameDraft = ref("")
function startRename(inst: { uid: string; cardId: string; label?: string }) {
  /* 预填「现在看到的那个名字」，不是空框：空框连位置都看不见 */
  renameDraft.value = itemName(inst)
  renameUid.value = inst.uid
  /* 只可能有一个标题在编辑：直接取它并全选 */
  nextTick(() => document.querySelector<HTMLInputElement>(".desk-caption-input")?.select())
}
function commitRename() {
  const uid = renameUid.value
  if (!uid) return
  const inst = desk.cards.find((c) => c.uid === uid)
  const next = renameDraft.value.trim()
  renameUid.value = ""
  if (!inst) return
  /* 改回默认名就等于清掉自定义名 */
  if (next === baseName(inst)) renameCard(uid, "")
  else if (next && next !== inst.label) renameCard(uid, next)
}

const rectOf = (c: { uid: string; x: number; y: number; w: number; h: number }) => projected.value.get(c.uid) ?? c

const captionStyle = (c: { uid: string; x: number; y: number; w: number; h: number }) => {
  const u = grid.value.unit
  const r = rectOf(c)
  return { left: `${r.x * u}px`, top: `${(r.y + r.h) * u + 2}px`, width: `${r.w * u}px` }
}
const cardCount = computed(() => desk.cards.filter((c) => !panel(c)).length)
/** 卡片下方那行字：卡片自己写的（日期 / 视图名 / 目标…）优先，没写就用卡片名 */
const baseName = (c: { cardId: string }) =>
  c.cardId === PANEL_CLOCK
    ? t("ui.desk.panelClock")
    : panel(c)
      ? t("ui.desk.panelTools")
      : getCard(c.cardId)?.name || t("common.card")
const itemName = (c: { cardId: string; label?: string }) => c.label || baseName(c)
const arrangeFeedback = ref("")
let feedbackTimer = 0
const arrangeHint = computed(() => {
  const active = drag.value && desk.cards[drag.value.index]
  if (!active) return arrangeFeedback.value || t("ui.desk.hintIdle")
  const preset = matchPreset(sizingOf(active.cardId), active.w, active.h)
  const tag = preset?.labelKey ? ` · ${t(preset.labelKey)}` : ""
  return `${drag.value?.resize ? t('ui.desk.hintResize') : t('ui.desk.hintMove')} · ${itemName(active)} · ${active.w} × ${active.h}${tag}`
})
const originStyle = computed(() => {
  const d = drag.value
  const u = grid.value.unit
  return d ? { left: `${d.bx * u}px`, top: `${d.by * u}px`, width: `${d.bw * u}px`, height: `${d.bh * u}px` } : {}
})

function tidyDesk() {
  endMove()
  normalizeSizes(grid.value.cols)
  flowDesk(grid.value.cols)
  const message = t("ui.desk.tidyDone", { n: cardCount.value })
  if (arranging.value) {
    arrangeFeedback.value = message
    window.clearTimeout(feedbackTimer)
    feedbackTimer = window.setTimeout(() => (arrangeFeedback.value = ""), 2200)
  } else toast(message)
}

function itemStyle(c: { uid: string; x: number; y: number; w: number; h: number }) {
  const u = grid.value.unit
  const r = rectOf(c)
  return { left: `${r.x * u}px`, top: `${r.y * u}px`, width: `${r.w * u}px`, height: `${r.h * u}px` }
}

const label = (c: { w: number; h: number }) => `${c.w}x${c.h}` as CardSize
const cardOf = (id: string) => getCard(id)?.component
const layoutOf = (c: { cardId: string; w: number; h: number }) => resolveLayout(sizingOf(c.cardId), c.w, c.h)

/** 右键尺寸子菜单直接切档 */
function resizeCard(inst: { uid: string; cardId: string; x: number; w: number; h: number }, w: number, h: number) {
  const b = boundsOf(sizingOf(inst.cardId))
  setDeskDims(inst.uid, w, h, b.maxW, b.maxH)
  const maxX = Math.max(0, grid.value.cols - w)
  if (inst.x > maxX) inst.x = maxX
}

/* 详情 / 全屏：每张卡一个独立弹窗。钉住的那个不被顶替，可以同时钉住多个。 */
interface DetailSheet {
  key: number
  uid: string
  cardId: string
  origin: DOMRect | null
  size: CardSize | ""
  open: boolean
  pinned: boolean
}
const sheets = ref<DetailSheet[]>([])
let sheetSeq = 0

const full = ref<{ open: boolean; uid: string; cardId: string; size: CardSize | "" }>({ open: false, uid: "", cardId: "", size: "" })
const refreshKey = ref(0)
const defOf = (s: DetailSheet) => getCard(s.cardId)
const titleOf = (s: DetailSheet) => desk.cards.find((c) => c.uid === s.uid)?.label || defOf(s)?.name || ""
const sizeOf = (s: DetailSheet) => defOf(s)?.detailSize

const dropSheet = (s: DetailSheet) => { sheets.value = sheets.value.filter((item) => item !== s) }

function expand(inst: { uid: string; cardId: string; w: number; h: number }, origin?: DOMRect) {
  if (arranging.value || !getCard(inst.cardId)) return
  /* 先清掉上一轮关掉的：只有还开着的弹窗参与下面两条判断。 */
  sheets.value = sheets.value.filter((s) => s.open)
  const same = sheets.value.find((s) => s.cardId === inst.cardId)
  if (same) {
    same.uid = inst.uid
    same.origin = origin || null
    same.size = label(inst)
    return
  }
  /* 只顶替未钉住的那一个；钉住的一个都不动，于是可以同时留多个。 */
  const spare = sheets.value.find((s) => !s.pinned)
  if (spare) Object.assign(spare, { uid: inst.uid, cardId: inst.cardId, origin: origin || null, size: label(inst) })
  else sheets.value.push({ key: ++sheetSeq, uid: inst.uid, cardId: inst.cardId, origin: origin || null, size: label(inst), open: true, pinned: false })
}

/** 点击卡片下方标题：统一打开该卡片的详情弹窗 */
function openFromCaption(inst: { uid: string; cardId: string; w: number; h: number }, e: MouseEvent) {
  if (arranging.value || renameUid.value === inst.uid) return
  const rect = (e.currentTarget as HTMLElement | null)?.getBoundingClientRect()
  expand(inst, rect)
}

function fullFromDetail(s: DetailSheet) {
  full.value = { open: true, uid: s.uid, cardId: s.cardId, size: s.size }
  dropSheet(s)
}

/* 设置 */
const settingsOpen = ref(false)
const settingsTab = ref("wallpaper")
const settingsOrigin = ref<DOMRect | null>(null)

/** 桌面空白处右键：添加卡片 / 设置 / 整理桌面（卡片自己的右键菜单已 stop，不会走到这里） */
function deskMenu(e: MouseEvent) {
  const menu = new Menu("desk-surface")
  menu.addItem({
    icon: "iconAdd",
    label: t("ui.desk.addCard"),
    click: () => openSettings("library"),
  })
  menu.addItem({
    icon: "iconSettings",
    label: t("common.settings"),
    click: () => openSettings("wallpaper"),
  })
  if (wallpaper.type !== "theme" && wallpaper.type !== "solid") {
    menu.addItem({
      icon: "iconImage",
      label: t("ui.desk.favoriteWallpaper"),
      click: async () => {
        try {
          toast((await favoriteWallpaper()) ? t("ui.desk.favoritedOk") : t("ui.desk.favoriteUnavailable"))
        } catch (err) {
          toast(t("ui.desk.favoriteFailed", { msg: (err as Error)?.message || t("ui.desk.unknown") }))
        }
      },
    })
  }
  menu.addSeparator()
  menu.addItem({
    icon: "iconLayoutGrid",
    label: t("ui.desk.tidy"),
    click: tidyDesk,
  })
  menu.addItem({
    icon: "iconLayout",
    label: arranging.value ? t("ui.desk.finishArrange") : t("ui.desk.arrangeDesk"),
    click: () => toggle(),
  })
  menu.open({ x: e.clientX, y: e.clientY })
}

function openSettings(tab: "wallpaper" | "cards" | "about" | "library", e?: MouseEvent) {
  settingsOrigin.value = (e?.currentTarget as HTMLElement | null)?.getBoundingClientRect() ?? null
  settingsTab.value = tab
  settingsOpen.value = true
}

function onKey(e: KeyboardEvent) {
  if (e.key !== "Escape" || e.defaultPrevented) return
  /* 下拉弹层开着时，Esc 只关闭它自己。 */
  if (document.querySelector(".desk-pop")) return
  if (full.value.open) full.value.open = false
  else if (!settingsOpen.value && arranging.value) {
    toggle(false)
    e.preventDefault()
    e.stopPropagation()
  }
}

/* 视口测量：量滚动层可用宽（已扣滚动条），去抖后写入 */
let stopViewport: (() => void) | null = null
/** 卡片可见性观察（入场动效重播） */
let io: IntersectionObserver
let raf = 0

/* ── 卡片可见性：桌面按滚动位置 + 格子几何直接算（O(n)、零观察者）──
 * 卡片里用 `useCardVisible(uid)` 读取；内嵌/预览等没有桌面上下文时恒为 true。 */
const visibleUids = reactive(new Set<string>())
provide(VISIBLE_KEY, { has: (uid: string) => visibleUids.has(uid) })

function updateVisible() {
  const el = scrollRef.value
  if (!el) return
  const unit = grid.value.unit || 1
  /* 上下各留 320px 预挂：快速滚动不卡白，也不会把"下两屏"的卡一并挂上 Protyle */
  const margin = 320
  const top = el.scrollTop - margin
  const bottom = el.scrollTop + el.clientHeight + margin
  for (const c of desk.cards) {
    const r = rectOf(c)
    const shown = r.y * unit < bottom && (r.y + r.h) * unit > top
    if (shown) visibleUids.add(c.uid)
    else visibleUids.delete(c.uid)
  }
}

function onScroll() {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    updateVisible()
  })
}

/**
 * 这一侧还能不能继续调尺寸？只要该轴不是固定值（min < max）即可拖拽；
 * 仅在 presets 卡所有档位该轴相等时变淡。
 */
function canResize(inst: { cardId: string; w: number; h: number }, edge: string) {
  const b = boundsOf(sizingOf(inst.cardId))
  return edge === "n" || edge === "s" ? b.minH < b.maxH : b.minW < b.maxW
}

/** 视口宽度只读一次；之后的尺寸变化全部由 ResizeObserver 事件驱动，不轮询 */
let lastCols = 0

function measure() {
  const w = Math.round(scrollRef.value?.clientWidth ?? 0)
  if (!w) return
  if (Math.abs(w - viewport.value) > 2) viewport.value = w
  /* 列数没变就不动卡片坐标：避免无谓的响应式写入与落盘 */
  if (!enterOn.value) replayEnter()
  if (grid.value.cols !== lastCols) {
    lastCols = grid.value.cols
    setRuntimeCols(lastCols)
    /* 视口列数变化只更新运行期列数，绝不写盘、绝不改写用户持久坐标 */
  }
  updateVisible()
}

onMounted(() => {
  document.addEventListener("keydown", onKey)
  measure()
  /* 跟随思源：主题属性/内联样式一变就重算镜像背景，不需要轮询 */
  /* 窗口拖拽时尺寸回调会连续触发：合并到每帧一次，避免重复重排 */
  /* 桌面进入视口时重播入场动效（切回标签页也能看到） */
  io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) replayEnter()
  })
  if (rootRef.value) io.observe(rootRef.value)

  /* 尺寸观察走共享实例（ui/observe）：全插件只保留一个 ResizeObserver */
  if (scrollRef.value) {
    stopViewport = observeSize(scrollRef.value, () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        measure()
      })
    })
    scrollRef.value.addEventListener("scroll", onScroll, { passive: true })
    updateVisible()
  }
})

/* 风格变了先同步给控件层：它决定用我们的 DOM 还是思源的 b3-* 组件 */
watch(() => appearance.style, (value) => syncDeskStyle(value), { immediate: true })

/* 投影位置变化（增删 / 拖放 / 侧栏折行）后同步更新可见性 */
watch(projected, () => updateVisible(), { flush: "post" })

/* 卡片点了自己的某个入口（分组、某一天）→ 这里替它打开详情 */
watch(
  () => detailRequest.value,
  (req) => {
    if (!req) return
    const inst = desk.cards.find((c) => c.cardId === req.cardId && !c.cardId.startsWith("@"))
    detailRequest.value = null
    if (!inst) return
    if (req.patch) Object.assign(stateOf<Record<string, unknown>>(inst.uid, {}), req.patch)
    expand({ uid: inst.uid, cardId: inst.cardId, w: inst.w, h: inst.h })
  },
)

/* 有任一弹层（详情 / 全屏）打开时打个标记：思源的弹窗与菜单要抬到插件之上才点得到，
   平时不加，避免影响思源自己的层级。 */
watch(
  () => sheets.value.filter((s) => s.open).length + (full.value.open ? 1 : 0),
  (n) => document.body.classList.toggle("desk-overlay", n > 0),
  { immediate: true },
)

onBeforeUnmount(() => {
  document.body.classList.remove("desk-overlay")
  cancelAnimationFrame(enterRaf)
  io.disconnect()
  stopViewport?.()
  stopViewport = null
  scrollRef.value?.removeEventListener("scroll", onScroll)
  if (raf) cancelAnimationFrame(raf)
  window.clearTimeout(feedbackTimer)
  document.removeEventListener("keydown", onKey)
})
</script>

<style scoped>
/* 滚动层：壁纸在它之外，滚动条不显示也不占位 */
.desk-scroll { position: absolute; inset: 0; overflow: auto; overflow-anchor: none; scrollbar-width: none; }
.desk-scroll::-webkit-scrollbar { width: 0; height: 0; }
.desk-canvas { position: relative; }
/* ── 物件：卡片 / 时钟 / 工具组同一落位 ── */
/* 位置变化交给 CSS 过渡：整理/补位变成滑动动画，JS 只负责写坐标 */
.item {
  position: absolute;
  min-width: 0;
  min-height: 0;
  contain: layout style;
  transition:
    left var(--desk-dur) var(--desk-ease-out),
    top var(--desk-dur) var(--desk-ease-out),
    width var(--desk-dur) var(--desk-ease-out),
    height var(--desk-dur) var(--desk-ease-out);
}

/* 整理模式的材质、网格与操作控件统一由 styles/index.css 提供。 */
.item.is-panel { overflow: visible; z-index: 6; }
.item.is-dragging {
  z-index: 20;
  transition: none;
  will-change: left, top, width, height;
}
.item.is-dragging :deep(.frame),
.item.is-dragging :deep(.frame *) { pointer-events: none; }

/* 工具组：品牌标常驻，悬停时向左展开操作按钮。 */
.tools { position: relative; display: grid; place-items: center; width: 100%; height: 100%; --tool: 44px; }
.brand { width: var(--tool); height: var(--tool); }
.brand svg { fill: currentColor; stroke: none; }
.actions { position: absolute; top: 50%; right: calc(var(--tool) + 6px); display: none; width: max-content; transform: translateY(-50%); gap: var(--desk-sp-1); }
.tools:hover .actions, .tools:focus-within .actions { display: flex; }
/* ── 空态 ── */
.empty { padding: 40px 20px 80px; text-align: center; color: rgb(255 255 255 / 70%); }
</style>
