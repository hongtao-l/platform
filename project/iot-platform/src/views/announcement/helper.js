// 更新日志页标签与查询参数（纯逻辑，供组件与单测复用）

// 标签 key
export const ANNOUNCEMENT_TAB = {
  ALL: 'all',
  UNREAD: 'unread',
}

// 标签项（a-tabs :items）
export const ANNOUNCEMENT_TABS = [
  { key: ANNOUNCEMENT_TAB.ALL, label: '全部' },
  { key: ANNOUNCEMENT_TAB.UNREAD, label: '未读' },
]

/**
 * 构建更新日志列表查询参数
 * @param {{tab?:string, page?:number, pageSize?:number}} opts
 * @returns {{page:number, pageSize:number, unreadOnly?:boolean}}
 */
export function buildAnnouncementQuery({ tab = ANNOUNCEMENT_TAB.ALL, page = 1, pageSize = 5 } = {}) {
  const query = { page, pageSize }
  if (tab === ANNOUNCEMENT_TAB.UNREAD) query.unreadOnly = true
  return query
}
