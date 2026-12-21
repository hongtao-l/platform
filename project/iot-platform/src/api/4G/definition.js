import { request } from "@/utils/request.js";

/**
 * 获取卡商定义列表
 * @param {Object} params - { page, pageSize,name }
 */
export function getCardDefinitionList(params) {
    return request.Get("/flow/getFlowMerchantGroupList", {
        params,
        meta: {}
    });
}

/**
 * 新增卡商定义
 * @param {Object} data - { name }
 */
export function addCardDefinition(data) {
    return request.Post("/flow/addFlowMerchantGroup", data, {
        meta: {}
    });
}

/**
 * 修改卡商定义
 * @param {Object} data - { id, name }
 */
export function updateCardDefinition(data) {
    return request.Put("/flow/updateFlowMerchantGroup", data, {
        meta: {}
    });
}

/**
 * 删除卡商定义
 * @param {String|Number} id
 */
export function deleteCardDefinition(id) {
    return request.Delete(`/flow/deleteFlowMerchantGroup/${id}`, {
        meta: {}
    });
}

/**
 * 获取卡商对接企业列表
 * @param {String|Number} id - 卡商ID
 */
export function getCardDefinitionCompanyList(id) {
    return request.Get(`/flow/getFlowMerchantGroupCompanyList/${id}`, {
        meta: {}
    });
}


/**
 * 获取卡商列表部分也
 */
export function getCardDefinitions() {
    return request.Get(`/flow/getFlowMerchantGroupBox`, {
        meta: {}
    });
}

