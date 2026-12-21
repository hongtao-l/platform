// 全局更新日志流光字幕 — 纯逻辑（无副作用，供组件与单测复用）

// 字幕最多展示的未读公告条数
export const MAX_CAPTIONS = 10

// 单条字幕正文（「内容」部分）展示的最大字符数，超出以省略号结尾
export const MAX_CONTENT_LENGTH = 40

// 省略号
export const ELLIPSIS = '...'

// 字幕跳转目标（更新日志时间轴）
export const CAPTION_HREF = '/announcement'

/**
 * 去除 Markdown 语法，压成单行纯文本（用于字幕「内容」展示）
 * @param {string} md 公告 Markdown 正文
 * @returns {string}
 */
export function markdownToPlainText(md) {
  if (!md || typeof md !== 'string') return ''
  return md
    .replace(/```[\s\S]*?```/g, ' ') // 代码块
    .replace(/`([^`]*)`/g, '$1') // 行内代码
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // 图片
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // 链接保留文字
    .replace(/^\s{0,3}#{1,6}\s+/gm, '') // 标题
    .replace(/^\s{0,3}>\s?/gm, '') // 引用
    .replace(/^\s*([-*+]|\d+\.)\s+/gm, '') // 列表
    .replace(/[*_~]/g, '') // 加粗/斜体/删除线
    .replace(/\s+/g, ' ') // 换行/多空格折叠
    .trim()
}

/**
 * 组装字幕文案：`标题：内容`；内容过长截断并以「...」结尾；无内容时只显示标题
 * @param {string} title 公告标题
 * @param {string} content 公告正文（Markdown）
 * @param {number} maxContent 「内容」最大字符数，默认 MAX_CONTENT_LENGTH
 * @returns {string}
 */
export function buildCaptionText(title, content, maxContent = MAX_CONTENT_LENGTH) {
  const t = (title || '').trim()
  const c = markdownToPlainText(content)
  if (!c) return t
  const shown = c.length > maxContent ? c.slice(0, maxContent) + ELLIPSIS : c
  return `${t}：${shown}`
}

/**
 * 从未读公告列表构建字幕项
 * @param {Array<{id:number,title:string,content:string,isRead:boolean}>} list /announcement/list 返回的 list
 * @param {number} max 条数上限，默认 MAX_CAPTIONS
 * @returns {Array<{key:number,text:string,tone:string,href:string}>}
 */
export function buildUnreadCaptions(list, max = MAX_CAPTIONS) {
  if (!Array.isArray(list)) return []
  return list
    .filter(item => item && !item.isRead && item.title)
    .slice(0, max)
    .map(item => ({
      key: item.id,
      text: buildCaptionText(item.title, item.content),
      tone: 'info',
      href: CAPTION_HREF,
    }))
}

/**
 * 是否需要展示字幕（更新日志页内与登录页不展示）
 * @param {string} path 当前路由 path
 */
export function shouldShowCaption(path) {
  return path !== CAPTION_HREF && path !== '/login'
}
