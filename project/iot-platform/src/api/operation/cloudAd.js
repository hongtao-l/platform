import { request } from '@/utils/request.js'

/**
 * 设备消息详情页云存广告（生态侧配置）接口封装
 * 契约来源：ecosystem-platform/api/cloudad.api
 * 技术方案：herness/02-技术设计/golang端/技术方案/设备消息详情页云存广告-生态配置页-技术方案.md
 *
 * 约定：
 * - 按企业维度隔离：一个企业一份总开关 + 一组规则，所有请求都必须带 companyId
 * - 总开关与规则分开保存；任意一次成功保存都会推进该企业的 saveSeq
 * - 规则不分页（单企业上限 200 条），排序由后端决定（优先级 → 最后保存时间 → 保存序号）
 * - 注册日期用 YYYY-MM-DD 字符串透传，避免时区偏移
 */
const BASE = '/cloudAd'

// ==================== 总开关 ====================

/**
 * 读取企业总开关、保存序号与最后操作人/时间
 * @param {object} params - { companyId }
 * @returns {Promise<{data: {enabled: number, saveSeq: number, updatedBy: string, savedAt: number}}>}
 */
export function getCloudAdConfig(params) {
    return request.Get(`${BASE}/config`, { params, meta: {} })
}

/**
 * 保存企业总开关（0=无广告，1=有广告），关闭时保留规则
 * @param {object} data - { companyId, enabled }
 */
export function updateCloudAdConfig(data) {
    return request.Post(`${BASE}/config/update`, data, { meta: {} })
}

// ==================== 规则 ====================

/**
 * 规则列表（keyword 对规则名称模糊搜索，空=全部）
 * @param {object} data - { companyId, keyword }
 * @returns {Promise<{data: {list: Array}}>}
 */
export function listCloudAdRule(data) {
    return request.Post(`${BASE}/rule/list`, data, { meta: {} })
}

/**
 * 规则详情（编辑回显，含 version 乐观锁）
 * @param {number} id - 规则ID
 * @param {string} companyId - 企业ID
 */
export function getCloudAdRuleDetail(id, companyId) {
    return request.Get(`${BASE}/rule/detail`, { params: { id, companyId }, meta: {} })
}

/**
 * 新增规则
 * @param {object} data - SaveCloudAdRuleReq（含 companyId、locationKey）
 */
export function createCloudAdRule(data) {
    return request.Post(`${BASE}/rule/create`, data, { meta: {} })
}

/**
 * 编辑规则（必须带 id + version，冲突返回 41202）
 * @param {object} data - { id, version, companyId, ...SaveCloudAdRuleReq }
 */
export function updateCloudAdRule(data) {
    return request.Post(`${BASE}/rule/update`, data, { meta: {} })
}

/**
 * 启停规则（视为一次保存，刷新保存时间/序号/版本）
 * @param {object} data - { id, companyId, status, version }
 */
export function updateCloudAdRuleStatus(data) {
    return request.Post(`${BASE}/rule/status`, data, { meta: {} })
}
