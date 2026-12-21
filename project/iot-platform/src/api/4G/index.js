import { request } from "@/utils/request.js";

/**
 * 获取4G卡商配置列表
 * @param {Object} params - { cardType, page, pageSize }
 */
export function getCardMerchantList(params) {
    return request.Get("/flow/getFlowMerchantConfigList", {
        params,
        meta: {
        }
    });
}

/**
 * 新增卡商配置
 * @param {Object} data - { merchantName, poolId, apiDomain, purchaseUrl }
 */
export function addCardMerchant(data) {
    return request.Post("/flow/addFlowMerchantConfig", data, {
        meta: {
        }
    });
}

/**
 * 删除卡商
 * @param {String} id - 卡商ID
 */
export function deleteCardMerchant(id) {
    return request.Delete(`/flow/deleteFlowMerchantConfig/${id}`, {
        meta: {
        }
    });
}

/**
 * 获取签名配置
 * @param {String} id - 卡商ID
 */
export function getSignConfig(id) {
    return request.Get(`/flow/getFlowMerchantSecret/${id}`, {
        meta: {
        }
    });
}

/**
 * 验证签名
 * @param {Object} data - { id }
 */
export function verifySignature(id) {
    return request.Post("/flow/verifyFlowMerchantSign", { id }, {
        meta: {
            notMessage: true
        }
    });
}

/**
 * 修改卡商配置
 * @param {Object} data - { id, merchantName, apiDomain, purchaseUrl }
 */
export function updateCardMerchant(data) {
    return request.Put("/flow/updateFlowMerchantConfig", data, {
        meta: {
        }
    });
}

/**
 * 获取卡商详情
 * @param {String|Number} id
 */
export function getCardMerchant(id) {
    return request.Get(`/flow/getFlowMerchantConfigDetail/${id}`, {
        meta: {
        }
    });
}


/**
 * 获取4G卡列表
 * @param {Object} params - { iccid, status, page, pageSize }
 */
export function get4GCardList(params) {
    return request.Get("/flow/getFlowCardList", {
        params,
        meta: {
        }
    });
}

/**
 * 导入4G卡
 * @param {Object} data - { merchantId, operator, usageType, file, transferToCompanyId, remark }
 */
export function import4GCard(data) {
    return request.Post("/flow/importFlowCard", data, {
        meta: {
        }
    });
}

/**
 * 查询4G卡用量（仅卡商已关联流量池的卡可查）
 * @param {Number} cardId
 */
export function getFlowCardUsage(cardId) {
    return request.Get("/flow/getFlowCardUsage", {
        params: { cardId },
        meta: {
        }
    });
}

/**
 * 刷新4G卡数据（仅卡商已关联流量池的卡）
 * @param {Number} id 4G卡ID
 */
export function refreshFlowCard(id) {
    return request.Post("/flow/refreshFlowCard", { id }, {
        meta: {
        }
    });
}

/**
 * 获取4G卡调拨历史
 * @param {Object} params - { iccid, page, pageSize }
 */
export function getCardHistory(params) {
    return request.Get("/flow/getFlowCardTransferRecordList", {
        params,
        meta: {
        }
    });
}

/**
 * 导出4G卡调拨详情
 * @param {String} id - 调拨记录ID
 */
export function exportCardDetail(id) {
    return request.Get(`/flow/exportFlowCardTransferRecord`, {
        meta: {
            requestType: "blob"
        },
        params: { id },
    });
}

/**
 * 获取4G卡商列表（下拉选项）
 */
export function getCardMerchantOptions() {
    return request.Get("/flow/getFlowMerchantOptions", {
        meta: {
        }
    });
}

/**
 * 获取卡商分组下拉列表
 */
export function getFlowMerchantGroupBox() {
    return request.Get("/flow/getFlowMerchantGroupBox", {
        meta: {
        }
    });
}

/**
 * 可绑定的流量池（平台管理员=全部；企业=平台池 + 当前企业池）
 */
export function getMerchantPoolOptions() {
    return request.Get("/flowPool/pool/options", {
        meta: {}
    });
}
