import { request } from '@/utils/request.js'

const BASE = '/profitShare/ad'

// ========== 分润配置 ==========
export function getConfigList(params) {
  return request.Get(`${BASE}/config/list`, { params })
}
export function getConfigDetail(id) {
  return request.Get(`${BASE}/config/detail/${id}`)
}
export function createConfig(data) {
  return request.Post(`${BASE}/config`, data)
}
export function updateConfig(data) {
  return request.Put(`${BASE}/config`, data)
}
export function toggleConfigStatus(data) {
  return request.Put(`${BASE}/config/status`, data)
}
export function deleteConfig(id) {
  return request.Delete(`${BASE}/config/${id}`)
}
export function getAvailableAppList(params) {
  return request.Get(`${BASE}/config/availableApp`, { params })
}

// ========== 分润账单（支出/收入统一，type: 1=分成支出 2=分成收入） ==========
export function getBillList(params) {
  return request.Get(`${BASE}/bill/list`, { params })
}
export function getBillDetail(params) {
  return request.Get(`${BASE}/bill/detail`, { params })
}
export function exportBillDetail(params) {
  return request.Get(`${BASE}/bill/detailExport`, {
    params,
    meta: { requestType: 'blob' },
  })
}
export function getBillSearchCondition(params) {
  return request.Get(`${BASE}/bill/searchCondition`, { params })
}
export function addManualBill(data) {
  return request.Post(`${BASE}/bill/manual`, data)
}
export function getBillPreview(params) {
  return request.Get(`${BASE}/bill/monthly/preview`, { params })
}
export function exportBill(params) {
  return request.Get(`${BASE}/bill/export`, {
    params,
    meta: { requestType: 'blob' },
  })
}
export function getBillTotal(params) {
  return request.Get(`${BASE}/bill/total`, { params })
}
