// 产品状态：与旧版 product_status 业务口径保持一致
// 2「可发布」在旧版 PRD F-02 中已废弃，任何新代码不再写入
export const PRODUCT_STATUS = {
  DEVELOPING: 1,
  RELEASING: 3,
  RELEASED: 4,
  RELEASE_FAILED: 5
}

export const PRODUCT_STATUS_MAP = {
  1: '开发中',
  2: '开发中', // 历史遗留值，已废弃，仅兼容展示
  3: '发布中',
  4: '已发布',
  5: '发布失败'
}

export function productStatusLabel(status) {
  return PRODUCT_STATUS_MAP[status] || '—'
}
