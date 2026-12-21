import { request } from "@/utils/request.js"

// ==================== 商务规则 CRUD ====================

/** 获取商务规则列表 */
export function getBusinessRuleList(params) {
    return request.Get("/profitShare/businessRule/list", { params, meta: {} })
}

/** 获取商务规则详情 */
export function getBusinessRuleDetail(id) {
    return request.Get(`/profitShare/businessRule/detail/${id}`, { meta: {} })
}

/** 创建商务规则 */
export function addBusinessRule(data) {
    return request.Post("/profitShare/businessRule", data, { meta: {} })
}

/** 修改商务规则 */
export function updateBusinessRule(data) {
    return request.Put("/profitShare/businessRule", data, { meta: {} })
}

/** 修改商务规则名称 */
export function updateBusinessRuleName(data) {
    return request.Put("/profitShare/businessRule/name", data, { meta: {} })
}

/** 删除商务规则（平台管理账号需传 companyId 指定规则所属企业） */
export function deleteBusinessRule(id, companyId) {
    return request.Delete(`/profitShare/businessRule/${id}`, {}, {
        params: companyId ? { companyId } : {},
        meta: {},
    })
}

// ==================== 支付通道手续费 ====================

/** 保存支付通道手续费 */
export function savePaymentFee(data) {
    return request.Post("/profitShare/businessRule/paymentFee", data, { meta: {} })
}

// ==================== 关联企业 ====================

/** 获取关联企业列表 */
export function getRuleCompanyList(ruleId) {
    return request.Get(`/profitShare/businessRule/company/list/${ruleId}`, { meta: {} })
}

/** 添加关联企业（批量） */
export function addRuleCompany(data) {
    return request.Post("/profitShare/businessRule/company", data, { meta: {} })
}

/** 获取可关联企业列表（已过滤所有规则下已关联的企业） */
export function getAvailableCompaniesForRule(companyId) {
    return request.Get("/profitShare/businessRule/company/available", {
        params: companyId ? { companyId } : {},
        meta: {},
    })
}

/** 移除关联企业（平台管理账号需传 companyId 指定规则所属企业） */
export function deleteRuleCompany(id, companyId) {
    return request.Delete(`/profitShare/businessRule/company/${id}`, {}, {
        params: companyId ? { companyId } : {},
        meta: {},
    })
}
