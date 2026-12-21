import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";
/**
 * 本页面中所有 capabilityScheme 均为1，固定为标准能力服务，高级能力请到其他文件中新增
 * 
 * */


/**
 * @description 获取IOT分类列表下的标准能力列表
 * @param {string} categoryId 分类ID
 */
export function getIotCategorCapabilityList(categoryId, moduleId,other={}) {
    const app = useAppStore();
    return request.Post("/iot/capability/list",{
            moduleId, // 能力模块的id
            capabilityScheme: 1, // 1.标准能力 2.高级能力
            companyId: app.companyId,
            categoryId,
            sourceType: 2,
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
export function addIotCategoCapability(data) {
    const app = useAppStore();
    return request.Post("/iot/capability/add", {
        companyId: app.companyId,
        sourceType: 2,
        capabilityScheme: 1,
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
export function updateIotCategoCapability(data) {

    return request.Post("/iot/capability/update", {
        ...data
    }, {
        meta: {
            
        },
    });
}



/**
 * @description 删除IOT分类列表下的标准能力列表
 * @param {number} id 唯一id
 */
export function deleteIotCategoCapability(id) {
    return request.Delete("/iot/capability/delete", {}, {
        meta: {
            
        },
        params: {
            id
        }
    });
}






// =======================下面是自定义侧栏接口





/**
 * @description 获取IOT分类列表下的能力模块列表
 * @param {string} categoryId 分类ID
 */
export function getIotCategorModuleList(categoryId) {
    const app = useAppStore();
    return request.Get("/iot/module/list", {
        meta: {
            
        },
        params: {
            companyId: app.companyId,
            categoryId,
            sourceType: 2
        }
    });
}


/**
 * @description 添加IOT分类列表下的能力模块列表
 * @typedef {Object} data
 * @property {string} name 分类名称
 * @property {String} Identifier 标识符
 */
export function addIotCategorModule(data) {
    const app = useAppStore();
    return request.Post("/iot/module/add", {
        companyId: app.companyId,
        sourceType: 2,
        ...data
    }, {
        meta: {
            
        },
    });
}



/**
 * @description 添加IOT分类列表下的能力模块列表
 * @typedef {object} data
 * @property {string} name 分类名称
 * @property {string} Identifier 标识符
 * @property {number} id 唯一id
 */
export function updateIotCategorModule(data) {
    return request.Post("/iot/module/update", data, {
        meta: {
            
        },
    });
}



/**
 * @description 添加IOT分类列表下的能力模块列表
 * @param {number} id 唯一id
 */
export function deleteIotCategorModule(id) {
    return request.Delete("/iot/module/delete", {}, {
        meta: {
            
        },
        params: {
            id
        }
    });
}
