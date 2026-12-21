import { request } from '@/utils/request.js'

const BASE = '/adIncome'

// 核心指标汇总（累计/当月/上月，分币种；后端不下发抽佣/净收益，前端按收益值推导）
export function getSummary() {
  return request.Get(`${BASE}/summary`)
}

// 收益趋势（rangeType: 1近7天 2近30天 3本月 4近3个月 5近6个月 6近一年）
export function getTrend(params) {
  return request.Get(`${BASE}/trend`, { params })
}

// 收益记录分页明细
export function getRecordList(params) {
  return request.Get(`${BASE}/record/list`, { params })
}

// 收益记录 CSV 导出（blob，拦截器已处理 JSON 错误响应）
export function exportRecord(params) {
  return request.Get(`${BASE}/record/export`, {
    params,
    meta: { requestType: 'blob' },
  })
}
