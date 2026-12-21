import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";
/**
 * @description 获取IOT类目下的高级能力组合表格
 * @param {string | number} combinationId 组合id
 */
export function getIotCategorListCapability(combinationId) {
    const app = useAppStore();
    return request.Get("/iot/combination/listCapability", {
        meta: {
            
        },
        params: {
            combinationId,
            // categoryId,
            companyId: app.companyId // 写死0 因为只有平台能创建
        }
    });
}

/**
 * @description 添加IOT类目下的能力组合表格
 * @param {string | number} combinationId 组合id
 * @param {Array} capabilitySelectedList 添加完毕的组合能力
 */
export function addIotCategorListCapability(combinationId, capabilitySelectedList) {
    return request.Post("/iot/combination/addCapability", {
        combinationId,
        capabilitySelectedList
    }, {
        meta: {
            
        },
    });
}




/**
 * @description 删除IOT类目下的能力组合表格
 * @param {number | string} combinationId 组合id
 * @param {number | string} capabilityId 能力id
 */
export function deleteIotCategorListCapability(combinationId, capabilityId) {
    return request.Delete("/iot/combination/deleteCapability", {}, {
        meta: {
            
        },
        params: {
            combinationId, capabilityId
        }
    });
}