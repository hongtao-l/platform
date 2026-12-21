import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";

/**
 * @description 创建商户号
 * @param {Object} data - 商户号信息
 */
export function createMerchant(data) {
    const app = useAppStore();
    // 如果调用方未显式传入 companyId，则使用当前企业ID；否则保持传入值
    const companyId = data.companyId !== undefined ? data.companyId : app.companyId
    return request.Post("/merchant/create", { ...data, companyId }, {
        meta: {

        }
    });
}

/**
 * @description 删除商户号
 * @param {String} id - 商户号ID
 */
export function deleteMerchant(id) {
    return request.Delete(`/merchant/delete`, {  }, {
        params:{id},
        meta: {
            
        }
    });
}

/**
 * @description 获取商户号详情
 * @param {String} id - 商户号ID
 */
export function getMerchantDetail(id) {
    return request.Get(`/merchant/detail`, {
        params: { id },
        meta: {
            
        }
    });
}

/**
 * @description 获取商户号列表
 */
export function getMerchantList(data) {
    const app = useAppStore();
    return request.Get("/merchant/getMerchantList", {
        params: {
            companyId: app.companyId,
            ...data,
        },
        meta: {
            
        }
    });
}

/**
 * @description 获取商户号分页列表
 * @param {Object} data - 分页参数
 */
export function getMerchantPageList(data) {
    const app = useAppStore();
    return request.Post("/merchant/list", { companyId: app.companyId, ...data }, {
        meta: {
            
        }
    });
}

/**
 * @description 更新商户号
 * @param {Object} data - 商户号信息
 */
export function updateMerchant(data) {
    const app = useAppStore();
    return request.Post("/merchant/update", { companyId: app.companyId, ...data }, {
        meta: {
            
        }
    });
}

/**
 * @description 获取平台商户号列表（分组格式，用于App版本表单下拉）
 */
export function getPlatformMerchantList(data) {
    return request.Get("/merchant/getPlatformMerchantList", {
        params: { ...data },
        meta: {

        }
    });
}

/**
 * @description 获取商户号被引用的App列表
 * @param {Number} id - 商户号ID
 */
export function getMerchantReferencedApps(id) {
    return request.Get("/merchant/referencedApps", {
        params: { id },
        meta: {

        }
    });
}

