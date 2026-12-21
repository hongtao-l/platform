import { request } from "@/utils/request.js"

/** SaaS审核列表 */
export function getSaasAuditList(params) {
  return request.Post('/saas-audit/list', params)
}

/** 审核SaaS（通过/驳回） */
export function auditSaas(data) {
  return request.Post('/saas-audit/audit', data)
}

/** 查看SaaS配置 */
export function getSaasConfig(params) {
  return request.Get('/saas-audit/detail', { params })
}
