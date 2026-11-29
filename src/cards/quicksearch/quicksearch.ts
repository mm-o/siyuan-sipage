/**
 * 快速搜索 —— 模型（卡片与详情共用）
 *
 * 只做三件事：状态（关键词 / 范围 / 最近搜索）、查询、文本清理。
 * 查询走思源 SQL（`/api/query/sql`），只读、参数转义、限制条数；失败原样抛出由 UI 显示。
 */
import { stateOf } from "@/core/store"
import { sql } from "@/core/util"
import { t } from "@/core/i18n"

/** 搜索范围：全部 / 只看标题（文档名）/ 只看正文块 */
export type SearchMode = "all" | "title" | "content"

export interface SearchHit {
  /** 打开用的文档 id（命中块所在文档） */
  id: string
  title: string
  /** 文档路径（hpath），用于区分同名文档 */
  path: string
  /** 命中片段（已去 markdown 噪声） */
  snippet: string
}

interface SearchState {
  /** 只存范围和最近搜索：关键词不落盘，刷新后重新输入（避免每次启动都自动搜一遍） */
  mode: SearchMode
  /** 最近搜过的关键词，最多 6 个（点一下就能再搜） */
  recent: string[]
}

const RECENT_MAX = 6

export function searchOf(uid: string): SearchState {
  return stateOf<SearchState>(uid, { mode: "all", recent: [] })
}

/** SQL 只读、单引号转义；空白关键词直接返回空数组，不发请求 */
export async function runSearch(keyword: string, mode: SearchMode = "all", limit = 20): Promise<SearchHit[]> {
  const k = keyword.trim().replace(/'/g, "''")
  if (!k) return []
  const count = Math.min(50, Math.max(1, Math.round(limit)))
  const scope = mode === "title" ? "and type = 'd'" : mode === "content" ? "and type in ('p','h','l','i')" : ""
  const rows = await sql(
    `select id, root_id, content, hpath, type from blocks where content like '%${k}%' ${scope} order by updated desc limit ${count}`,
  )
  const seen = new Set<string>()
  const hits: SearchHit[] = []
  for (const row of rows) {
    const docId = String(row.root_id || row.id || "")
    if (!docId || seen.has(docId)) continue
    seen.add(docId)
    const path = String(row.hpath || "")
    hits.push({
      id: docId,
      title: titleOf(String(row.type || ""), String(row.content || ""), path),
      path,
      snippet: snippetOf(String(row.content || "")),
    })
  }
  return hits
}

function titleOf(type: string, content: string, path: string): string {
  if (type === "d" && content.trim()) return content.trim()
  const last = path.split("/").filter(Boolean).pop()
  return last || content.trim() || t("core.doc.untitled")
}

/** 去掉标题井号、列表符号、链接/引用等 markdown 噪声，压成一行 */
export function snippetOf(content: string): string {
  return content
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s{0,3}[-*+]\s+(\[[ xX]\]\s+)?/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

/** 记住关键词：去重、置顶、最多 6 个（写入实例状态，跟着 petal 走） */
export function rememberKeyword(state: SearchState, keyword: string) {
  const k = keyword.trim()
  if (!k) return
  state.recent = [k, ...state.recent.filter((item) => item !== k)].slice(0, RECENT_MAX)
}

export function clearRecent(state: SearchState) {
  state.recent = []
}
