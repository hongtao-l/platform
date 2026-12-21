import { request } from '@/utils/request.js'

const BASE = '/deviceBrand'

// 品牌设备规模（合计 + 各品牌 + 版本明细）
export function getSummary(params) {
  return request.Get(`${BASE}/summary`, { params })
}

// App 绑定情况趋势（granularity: 1 按周近8周 / 2 按月近12个月）
export function getTrend(params) {
  return request.Get(`${BASE}/trend`, { params })
}

// 导出预览（rangeType: 1近7日 2近30天 3本月 4上月 5近6个月 6近1年）
export function getExportPreview(params) {
  return request.Get(`${BASE}/export/preview`, { params })
}

// 按天导出 CSV（blob，拦截器已处理 JSON 错误响应）
export function exportBrand(params) {
  return request.Get(`${BASE}/export`, {
    params,
    meta: { requestType: 'blob' },
  })
}

// ===== 平台端「屏蔽配置」（仅平台可用；非平台后端返回权限错误）=====

// 配置列表（6 个查询条件 + 服务端分页）
export function listMaskConfig(data) {
  return request.Post(`${BASE}/mask/list`, data)
}

// 新增/编辑屏蔽配置（同一企业已存在时后端合并去重）
export function saveMaskConfig(data) {
  return request.Post(`${BASE}/mask/save`, data)
}

// 删除某企业的屏蔽配置（物理删除，删除后数据恢复统计）
export function deleteMaskConfig(data) {
  return request.Post(`${BASE}/mask/delete`, data)
}

// 屏蔽 App 明细（按 App 归属企业分组的树）
export function getMaskDetail(params) {
  return request.Get(`${BASE}/mask/detail`, { params })
}

// 可屏蔽 App 候选（该指定企业统计里出现过的 App-系统-区域）
export function listMaskCandidateApps(params) {
  return request.Get(`${BASE}/mask/candidateApps`, { params })
}
