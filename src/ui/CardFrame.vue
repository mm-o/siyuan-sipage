<template>
  <article
    ref="frameRef"
    class="frame desk-surface"
    :class="{ 'is-solid': solid, 'is-bare': !!def?.bare }"
    :data-skeleton="def?.skeleton"
    :data-scope="shell.scope"
    :data-surface="shell.frame"
    :data-content="shell.content"
    :data-card="cardId"
    :data-layout="layout"
    data-view="card"
    @click.capture="markInteractive"
    @click.stop="onClick"
    @contextmenu.prevent.stop="openMenu($event)"
  >
    <!-- 内容铺满整张卡片（无标题栏；自定义名称统一由桌面下方标题展示） -->
    <div class="body">
      <slot />
    </div>
  </article>
</template>

<script setup lang="ts">
/**
 * 卡片外框（无标题栏）
 *
 * 设计要点（apple-design-skill）：
 *   - 「内容优先」：卡片本身就是内容，不加标题栏（HIG 的 widget 惯例）
 *   - 卡片上没有悬浮控件：点一下就是详情，全屏在详情标题栏里（少就是多）
 *   - 材质统一：圆角/模糊/不透明度/阴影全部来自 CSS 变量（styles/index.css）
 *   - 菜单直接用思源原生 Menu：样式、图标、键盘、点外关闭全部跟思源一致，
 *     也不会有「图标被思源全局 svg{fill:currentColor} 填实」的问题（自绘菜单会被 Teleport 到 body 之外）。
 */
import { computed, ref } from "vue"
import { Menu } from "siyuan"
import { getCard } from "@/core/registry"
import { matchPreset, resolveLayout } from "@/core/sizing"
import { shellOf } from "@/ui/shell"
import { t } from "@/core/i18n"

/** preview=true 时只做静态展示（设置里的卡片预览用），不渲染悬浮控件、不弹菜单 */
const props = defineProps<{ cardId: string; w: number; h: number; preview?: boolean; label?: string }>()

const emit = defineEmits<{
  rename: []
  resize: [w: number, h: number]
  arrange: []
  expand: [DOMRect]
  refresh: []
  remove: []
}>()

const def = computed(() => getCard(props.cardId))
/** 语义版式（单一真源）：presets 精确命中档位，grid/free 按比例与面积派生 */
const layout = computed(() => resolveLayout(def.value?.sizing, props.w, props.h))
/** 外壳由「视觉骨架」派生（`ui/shell.ts`）：材质只换令牌值，不在这里按卡写特例 */
const shell = computed(() => ({ ...shellOf(def.value), scope: def.value?.scope ?? "full" }))
/** 厚实卡面（列表/数字/文档）沿用既有 `is-solid` 类名与样式，视觉不变 */
const solid = computed(() => shell.value.frame === "opaque")
/** 卡片只做一件事：点一下打开详情（全屏在详情里） */
const can = computed(() => ({ expand: !props.preview }))
const frameRef = ref<HTMLElement>()

const rect = (): DOMRect | undefined => frameRef.value?.getBoundingClientRect()

/**
 * 点卡片 = 打开详情；但**点卡片里的"输入类"元素不打开**。
 *
 * 统一在这里判断，卡片不用各写 @click.stop：输入框（备忘 / 快速记录 / 快速搜索）、
 * 链接、可编辑区都不该顺手把详情弹出来。
 * 其它按钮由卡片自己 `@click.stop`（快捷方式、勾选、列表行）或给区域加 `data-no-expand`
 * （番茄钟、图文卡的悬浮操作条）——这样日历卡里点日期格仍然能打开详情。
 */
/** 捕获阶段记下"这次点击落在可交互元素里"：目标元素可能在冒泡途中被重渲染，
 *  到 onClick 时已经认不出祖先关系，所以判断必须在捕获阶段做一次。 */
let suppressed = false
const INTERACTIVE = "input, textarea, select, a, [contenteditable='true'], [data-no-expand]"

function markInteractive(e: MouseEvent) {
  const el = e.target as HTMLElement | null
  suppressed = !!el?.closest?.(INTERACTIVE)
}

function onClick(e: MouseEvent) {
  if (!can.value.expand || suppressed) return
  const el = e.target as HTMLElement | null
  if (el?.closest?.(INTERACTIVE)) return
  emit("expand", rect() as DOMRect)
}

/** 右键与「⋯」共用一套菜单：打开 / 刷新 / 移除（尺寸改由整理模式拖动） */
function openMenu(e: MouseEvent) {
  if (props.preview) return
  const menu = new Menu("desk-card")
  menu.addItem({ icon: "iconOpen", label: t("common.open"), click: () => emit("expand", rect() as DOMRect) })
  const sizing = def.value?.sizing
  if (sizing?.mode === "presets" && sizing.presets.length > 1) {
    const active = matchPreset(sizing, props.w, props.h)
    menu.addItem({
      icon: "iconLayoutGrid",
      label: t("common.size"),
      submenu: sizing.presets.map((p) => ({
        icon: active && active.w === p.w && active.h === p.h ? "iconCheck" : undefined,
        label: p.labelKey ? `${p.w} × ${p.h} · ${t(p.labelKey)}` : `${p.w} × ${p.h}`,
        click: () => emit("resize", p.w, p.h),
      })),
    })
  }
  menu.addItem({ icon: "iconLayout", label: t("common.resize"), click: () => emit("arrange") })
  menu.addItem({ icon: "iconEdit", label: t("common.rename"), click: () => emit("rename") })
  menu.addItem({ icon: "iconRefresh", label: t("common.refresh"), click: () => emit("refresh") })
  menu.addSeparator()
  menu.addItem({ icon: "iconTrashcan", label: t("common.remove"), click: () => emit("remove") })

  // 「⋯」是按钮触发，鼠标没动过时 clientX/Y 为 0，落到按钮左下角
  menu.open(e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : anchorOf(e.currentTarget))
}

function anchorOf(target: EventTarget | null) {
  const r = (target as HTMLElement | null)?.getBoundingClientRect?.()
  return r ? { x: Math.round(r.left), y: Math.round(r.bottom) + 4 } : { x: 200, y: 200 }
}
</script>

<style scoped>
.frame {
  position: relative;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  cursor: pointer;
  --c-surface-radius: var(--desk-r-card);
  --c-surface: var(--c-panel-fill);
  --c-surface-blur: var(--desk-blur-regular);
  --c-surface-shadow: 0 6px 18px rgb(12 28 48 / calc(var(--desk-card-shadow, .34) * .5));
}

.body {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  overflow: hidden;
}

/* 信息卡使用同一材质的高可读变体。 */
.frame.is-solid { --c-surface: var(--c-surface-solid); }

/* 裸卡：外壳只保留圆角裁切，底色 / 描边 / 阴影 / 模糊全交回内容自己 */
.frame.is-bare {
  background: none;
  box-shadow: none;
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

/* 框架约定：卡槽里的卡片必须铺满（第三方/搬来的卡片常忘记写 100%） */
.body > * {
  width: 100%;
  height: 100%;
}

</style>
