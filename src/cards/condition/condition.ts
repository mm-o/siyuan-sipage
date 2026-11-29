/**
 * 条件文档卡 —— 模型（卡片与详情共用）
 *
 * 「把一次查询固化成一张卡」：内置三套（很久没更新 / 没有标签 / 今天新建），也可以自己写。
 * 安全边界：**只允许单条 SELECT**——去注释后校验关键字，写操作一律拒绝；再统一追加 limit。
 */
import { stateOf } from "@/core/store"
import { sql } from "@/core/util"
import { t } from "@/core/i18n"

export interface ConditionDef {
  id: string
  name: string
  /** 只读 SQL（前端白名单校验后才发出去） */
  stmt: string
  /** 最多显示多少条（1–50） */
  limit: number
}

export interface ConditionRow {
  id: string
  title: string
}

interface ConditionState {
  activeId: string
  /** 用户自定义的视图（内置的不存，升级时跟着代码走） */
  defs: ConditionDef[]
}

const DAY = 86_400_000

/** 内置三套：时间基准在运行时算，避免存一个会过期的 SQL */
export function builtins(): ConditionDef[] {
  const now = Date.now()
  const todayStart = new Date().setHours(0, 0, 0, 0)
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()
  const week = now - 7 * DAY
  const base = "select id, content as title from blocks where type = 'd'"
  return [
    {
      id: "stale",
      name: t("card.condition.builtinStale"),
      stmt: `${base} and updated < ${week} order by updated asc`,
      limit: 5,
    },
    {
      id: "stale30",
      name: t("card.condition.builtinStale30"),
      stmt: `${base} and updated < ${now - 30 * DAY} order by updated asc`,
      limit: 5,
    },
    {
      id: "todayNew",
      name: t("card.condition.builtinToday"),
      stmt: `${base} and created > ${todayStart} order by created desc`,
      limit: 5,
    },
    {
      id: "todayEdit",
      name: t("card.condition.builtinTodayEdit"),
      stmt: `${base} and updated > ${todayStart} order by updated desc`,
      limit: 5,
    },
    {
      id: "weekNew",
      name: t("card.condition.builtinWeekNew"),
      stmt: `${base} and created > ${week} order by created desc`,
      limit: 5,
    },
    {
      id: "monthNew",
      name: t("card.condition.builtinMonthNew"),
      stmt: `${base} and created > ${monthStart} order by created desc`,
      limit: 5,
    },
    {
      id: "untagged",
      name: t("card.condition.builtinUntagged"),
      stmt: `${base} and (tag is null or tag = '') order by updated desc`,
      limit: 5,
    },
    {
      id: "tagged",
      name: t("card.condition.builtinTagged"),
      stmt: `${base} and tag like '%#%' order by updated desc`,
      limit: 5,
    },
    {
      id: "empty",
      name: t("card.condition.builtinEmpty"),
      stmt: `${base} and length = 0 order by updated desc`,
      limit: 5,
    },
    {
      id: "todo",
      name: t("card.condition.builtinTodo"),
      stmt: `${base} and id in (select root_id from blocks where markdown like '%[ ]%') order by updated desc`,
      limit: 5,
    },
    {
      id: "cited",
      name: t("card.condition.builtinCited"),
      stmt: "select b.id as id, b.content as title, count(r.id) as n from blocks b join refs r on r.root_id = b.id where b.type = 'd' group by b.id order by n desc",
      limit: 5,
    },
  ]
}

export function conditionOf(uid: string): ConditionState {
  return stateOf<ConditionState>(uid, { activeId: "stale", defs: [] })
}

/** 全部视图：内置在前（可被同 id 的自定义覆盖），自定义在后 */
export function allConditions(state: ConditionState): ConditionDef[] {
  const base = builtins()
  const overrides = new Map(state.defs.map((def) => [def.id, def]))
  const merged = base.map((def) => overrides.get(def.id) ?? def)
  const extra = state.defs.filter((def) => !base.some((item) => item.id === def.id))
  return [...merged, ...extra]
}

/** 这个视图是否被改过（内置被覆盖 / 纯自定义都算） */
export function isCustomized(state: ConditionState, id: string): boolean {
  return state.defs.some((def) => def.id === id)
}

export function findCondition(state: ConditionState, id: string): ConditionDef | undefined {
  return allConditions(state).find((item) => item.id === id)
}

export function isBuiltin(id: string): boolean {
  return builtins().some((item) => item.id === id)
}

const FORBIDDEN = /\b(insert|update|delete|drop|alter|create|attach|detach|pragma|vacuum|replace|reindex|load_extension|into)\b/i

/** 校验：必须是一条 SELECT，且不含写操作关键字（先去掉注释再判断） */
export function checkStatement(stmt: string): string {
  const bare = stmt
    .replace(/--[^\n]*/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .trim()
  if (!bare) return t("card.condition.needStmt")
  if (!/^select\b/i.test(bare)) return t("card.condition.onlySelect")
  if (bare.includes(";") && bare.indexOf(";") !== bare.length - 1) return t("card.condition.singleOnly")
  if (FORBIDDEN.test(bare)) return t("card.condition.onlySelect")
  if (!/\bfrom\s+blocks\b/i.test(bare)) return t("card.condition.blocksOnly")
  return ""
}

/** 追加（或收紧）limit：语句里写了就尊重写的值，但夹在 1–50 */
export function withLimit(stmt: string, limit: number): string {
  const count = Math.min(50, Math.max(1, Math.round(limit) || 5))
  const bare = stmt.trim().replace(/;$/, "")
  return /\blimit\s+\d+/i.test(bare) ? bare.replace(/\blimit\s+\d+/i, `limit ${count}`) : `${bare} limit ${count}`
}

/** 跑一条条件，返回文档行（只取 id / title） */
export async function runCondition(def: ConditionDef): Promise<ConditionRow[]> {
  const problem = checkStatement(def.stmt)
  if (problem) throw new Error(problem)
  const rows = await sql(withLimit(def.stmt, def.limit))
  return rows
    .map((row) => ({ id: String(row.id || ""), title: String(row.title || row.content || "") }))
    .filter((row) => row.id)
}

/** 新建一个空白视图（id 用时间戳，够用且不需要 uuid 依赖） */
export function blankCondition(): ConditionDef {
  return {
    id: `custom-${Date.now().toString(36)}`,
    name: t("card.condition.newName"),
    stmt: "select id, content as title from blocks where type = 'd' order by updated desc",
    limit: 5,
  }
}

export function saveCondition(state: ConditionState, def: ConditionDef) {
  const i = state.defs.findIndex((item) => item.id === def.id)
  if (i >= 0) state.defs.splice(i, 1, def)
  else state.defs.push(def)
  state.activeId = def.id
}

export function removeCondition(state: ConditionState, id: string) {
  state.defs = state.defs.filter((item) => item.id !== id)
  if (isBuiltin(id)) return
  if (state.activeId === id) state.activeId = "stale"
}
