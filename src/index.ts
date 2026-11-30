import "@/styles/index.css"
import { Plugin, openTab } from "siyuan"
import { createApp, type App } from "vue"
import { SIPAGE_ICON } from "@/ui/controls"
import { bootStore, useStorage } from "@/core/store"
import { CARDS } from "@/core/registry"
import DeskShell from "@/ui/DeskShell.vue"
import { hydrateCards, startCardObserver, stopCardObserver, pickCardToInsert } from "@/embed/cards"
import { t } from "@/core/i18n"
import { setApp } from "@/core/quickdocs"

const TAB_TYPE = "sipage"

/** 插件入口只注册存储、页签、顶栏与命令。 */
export default class SiPagePlugin extends Plugin {
  async onload() {
    setApp(this.app)
    // 状态存思源的插件存储（petal 目录），重启后卡片与尺寸都还在
    useStorage({
      load: (key) => this.loadData(key),
      save: (key, value) => this.saveData(key, value),
    })

    /* 先把"类型"同步注册好：页签、侧栏、顶栏、命令。
       思源恢复页签发生在启动早期，晚注册会被标成「此页签的插件暂不可用」。 */
    this.addIcons(SIPAGE_ICON)
    this.registerTab()
    this.registerDock()
    this.addTopBar({
      icon: "iconSiPage",
      title: t("ui.app.title"),
      position: "right",
      callback: () => this.openDeskTab(),
    })
    this.addCommand({ langKey: "openDesk", hotkey: "", callback: () => this.openDeskTab() })
    this.addCommand({ langKey: "pinDesk", hotkey: "", callback: () => this.pinDeskTab() })
    this.addCommand({ langKey: "insertDeskCard", hotkey: "", callback: () => pickCardToInsert() })

    /* 再读状态：失败也不影响已经注册好的页签类型（顶多显示默认桌面）。 */
    try {
      await bootStore(CARDS.map((def) => def.id))
    } catch (error) {
      console.error("[siyuan-sipage] 读取插件状态失败，改用默认值", error) // i18n-keep
    }

    // 文档内嵌：先挂载已有占位，再持续监听
    hydrateCards(document)
    startCardObserver()
  }


  /** 页签类型：同步注册（思源恢复页签要用） */
  private registerTab() {
    this.addTab({
      type: TAB_TYPE,
      init(this: any) {
        const el: HTMLElement = this.element
        if (!el) return
        el.classList.add("desk-tab-root")
        const app: App = createApp(DeskShell)
        app.mount(el)
        this.__sipageApp = app
      },
      destroy(this: any) {
        try {
          this.__sipageApp?.unmount()
        } catch {}
        this.__sipageApp = undefined
      },
    })
  }

  /** 侧栏 dock：思源原生支持固定 / 取消固定 */
  private registerDock() {
    try {
      ;(this as any).addDock?.({
        type: TAB_TYPE,
        icon: "iconSiPage",
        title: t("ui.app.title"),
        hotkeys: [],
        index: 0,
        init(this: any) {
          const el: HTMLElement = this.element
          if (!el) return
          el.classList.add("desk-tab-root")
          const app: App = createApp(DeskShell)
          app.mount(el)
          this.__sipageDockApp = app
        },
        destroy(this: any) {
          try {
            this.__sipageDockApp?.unmount()
          } catch {}
          this.__sipageDockApp = undefined
        },
      })
    } catch (error) {
      console.warn("[siyuan-sipage] dock 注册失败（不影响页签）", error) // i18n-keep
    }
  }

  /** 固定到页签栏：思源 Tab 自带 pin()，固定状态会随布局保存 */
  private pinDeskTab() {
    this.openDeskTab()
    const tabs = this.getOpenedTab()[TAB_TYPE] || []
    const tab = tabs[0]?.tab as { pin?: () => void; headElement?: HTMLElement } | undefined
    try {
      tab?.pin?.()
    } catch (error) {
      console.warn("[siyuan-sipage] 固定页签失败", error) // i18n-keep
    }
  }

  onunload() {
    stopCardObserver()
  }

  /** 打开页签；已开着就聚焦 */
  private openDeskTab() {
    const existing = this.getOpenedTab()[TAB_TYPE] || []
    if (existing.length) {
      const first = existing[0]
      existing.slice(1).forEach((t) => {
        try {
          ;(t.tab as any)?.parent?.removeTab((t.tab as any).id, false, true, false)
        } catch {}
      })
      try {
        ;(first.tab as any)?.parent?.switchTab((first.tab as any).headElement, true)
      } catch {}
      return
    }
    openTab({
      app: this.app,
      custom: { id: `${this.name}${TAB_TYPE}`, icon: "iconSiPage", title: t("ui.app.title"), data: {} },
    })
  }
}
