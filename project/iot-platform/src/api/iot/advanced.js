import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";
/**
 * 本页面中所有 capabilityScheme 均是 2 固定为高级能力服务，标准能力请到其他文件中新增
 * 
 * */


/**
 * @description 获取IOT分类列表下的标准能力列表
 * @param {string} categoryId 分类ID
 */
export function getIotCategorAdvancedList(categoryId,other={}) {
    const app = useAppStore();
    return request.Post("/iot/capability/list", {
        capabilityScheme: 2, // 1.标准能力 2.高级能力
        companyId: "0",
        categoryId,
        sourceType: 1,
        ...other
    }, {
        meta: {
            
        },
    });
}


/**
 * @description 添加IOT分类列表下的标准能力列表
 * @typedef {Object} data
 * @property {string} name 能力名称
 * @property {String} moduleId 对应能力模块的ID
 * @property {String} Identifier 标识符
 * @property {String} capabilityScheme 新增类型 // 1.属性 2.服务 3.事件
 * @property {String} capabilityJson 编辑器的大JSON
 * @property {String} descr 描述
 */
export function addIotCategoAdvanced(data) {
    const app = useAppStore();
    return request.Post("/iot/capability/add", {
        companyId: app.companyId,
        sourceType: 1,
        capabilityScheme: 2,
        ...data
    }, {
        meta: {
            
        },
    });
}



/**
 * @description 添加IOT分类列表下的标准能力列表
 * @typedef {object} data
 * @property {string} name 能力名称
 * @property {String} Identifier 标识符
 * @property {String} capabilityScheme 新增类型 // 1.属性 2.服务 3.事件
 * @property {String} capabilityJson 编辑器的大JSON
 * @property {String} descr 描述
 * @property {number} id 唯一id
 */
export function updateIotCategoAdvanced(data) {

    return request.Post("/iot/capability/update", {
        ...data
    }, {
        meta: {
            
        },
    });
}



/**
 * @description 添加IOT分类列表下的标准能力列表
 * @param {number} id 唯一id
 */
export function deleteIotCategoAdvanced(id) {
    return request.Delete("/iot/capability/delete", {}, {
        meta: {
            
        },
        params: {
            id
        }
    });
}
