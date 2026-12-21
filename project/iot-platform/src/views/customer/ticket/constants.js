/**
 * 工单模块常量
 * 问题类型编号映射与后端 internal/global/const.go 的 TicketIssueTypeMap 保持一致
 * 落库与接口传输均为编号（uint8），文字仅用于前端展示
 */

// 问题类型编号 → 展示文字（顺序即展示顺序，key 与后端 TicketIssueTypeMap 一致）
export const TICKET_ISSUE_TYPE_MAP = {
  1: 'PAAS平台',
  2: 'SAAS平台',
  3: '生态平台',
  4: '安卓app',
  5: 'IOS APP',
  6: '固件问题',
  7: '固件SDK',
  8: '安卓SDK',
  9: 'IOS SDK',
  10: '设置问题',
}

// 问题类型下拉选项（按编号升序）
export const TICKET_ISSUE_TYPE_OPTIONS = Object.keys(TICKET_ISSUE_TYPE_MAP).map(Number).map(v => ({
  value: v,
  label: TICKET_ISSUE_TYPE_MAP[v],
}))
