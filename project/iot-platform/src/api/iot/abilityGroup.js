import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";

/**
 * @description 获取IOT类目下的能力组合列表
 * @param {string} categoryId 分类ID
 */
export function getIotCategorCombinationList(categoryId) {
    const app = useAppStore();
    return request.Get("/iot/combination/list", {
        meta: {
            
        },
        params: {
            companyId: app.companyId,
            categoryId,
        }
    });
}

/**
 * @description 添加IOT类目下的能力组合列表
 * @typedef {Object} data
 * @property {string} name 分类名称
 * @property {String} descr 标识符
 */
export function addIotCategorCombination(data) {
    const app = useAppStore();
    return request.Post("/iot/combination/add", {
        companyId: app.companyId,
        sourceType: app.sourceType,
        ...data
    }, {
        meta: {
            
        },
    });
}



/**
 * @description 添加IOT类目下的能力组合列表
 * @typedef {object} data
 * @property {string} name 分类名称
 * @property {string} Identifier 标识符
 * @property {number} id 唯一id
 */
export function updateIotCategorCombination(data) {
    const app = useAppStore()
    return request.Post("/iot/combination/update", {
        ...data,
    }, {
        meta: {
            
        },
    });
}



/**
 * @description 添加IOT类目下的能力组合列表
 * @param {number} id 唯一id
 */
export function deleteIotCategorCombination(id) {
    return request.Delete("/iot/combination/delete", {}, {
        meta: {
            
        },
        params: {
            id
        }
    });
}
