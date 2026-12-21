/**
 * 生态方案常量定义
 * 状态值与后端 global/const.go 严格对齐：
 *   SolutionStatusUnlisted = 0 （未上架）
 *   SolutionStatusListed   = 1 （已上架）
 *   SolutionStatusRemoved  = 2 （已下架）
 */

/** 上架状态 */
export const SOLUTION_STATUS = {
  UNLISTED: 0,
  LISTED:   1,
  REMOVED:  2,
}

/** 开放范围 */
export const OPEN_SCOPE = {
  PUBLIC:   1,
  TARGETED: 2,
}

export const SOLUTION_STATUS_MAP = {
  0: '未上架',
  1: '已上架',
  2: '已下架',
}

export const SOLUTION_STATUS_TAGS = [
  { value: 0, label: '未上架', type: 'info' },
  { value: 1, label: '已上架', type: 'success' },
  { value: 2, label: '已下架', type: 'danger' },
]

export const OPEN_SCOPE_MAP = {
  1: '公开',
  2: '定向开放',
}
