/**
 * 组装产测工具版本列表查询参数
 * - 版本号去除首尾空格，空串不传（避免后端把空串当模糊条件）
 * - 页码/每页数量兜底为合法正整数
 * @param {{version?: string, page?: number, pageSize?: number}} params
 */
export function buildToolListQuery({ version = '', page = 1, pageSize = 10 } = {}) {
  const query = {
    page: Number(page) > 0 ? Number(page) : 1,
    pageSize: Number(pageSize) > 0 ? Number(pageSize) : 10,
  }
  const v = (version || '').trim()
  if (v) query.version = v
  return query
}
