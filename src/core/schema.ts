/**
 * 存储结构版本与迁移（`docs/ARCHITECTURE.md`「状态与资源」）
 *
 * 只做一件事：**把老版本存下来的字段翻译成当前结构**，避免改字段名时静默丢用户数据。
 *
 * 规则（MUST）：
 *   1. 每次改动已落盘字段的**名字或形状**，必须加一个 `Migration`，并递增 `SCHEMA_VERSION`；
 *   2. 迁移只做"读旧值 → 写新值"，不碰 UI、不发请求、不依赖思源 API；
 *   3. 任何一步抛错都要停下并保留旧数据（绝不写半截），启动流程不因此中断。
 */
export const SCHEMA_VERSION = 1

type LoadRaw = (key: string) => Promise<unknown>
type SaveRaw = (key: string, value: unknown) => Promise<void>

export interface Migration {
  /** 迁移完成后达到的版本号（从 1 开始，连续） */
  to: number
  /** 一句话说明，出现在 CHANGELOG 与日志里 */
  note: string
  run: (load: LoadRaw, save: SaveRaw) => Promise<void>
}

/** 快速记录：1.0.4 的 `history: [{at,text,format,title,id}]` → 1.1.0 的 `marks: number[]` */
const quickNoteMarks: Migration = {
  to: 1,
  note: "快速记录 history → marks（只保留时间戳，卡片只用来算今天几条）",
  async run(load, save) {
    const box = (await load("quicknote")) as Record<string, unknown> | undefined
    if (!box || typeof box !== "object") return
    if (Array.isArray(box.marks)) return
    const legacy = box.history
    if (!Array.isArray(legacy)) return
    box.marks = legacy
      .map((row) => (typeof row === "number" ? row : (row as { at?: number })?.at))
      .filter((at): at is number => typeof at === "number")
    delete box.history
    await save("quicknote", box)
  },
}

export const MIGRATIONS: readonly Migration[] = [quickNoteMarks]
