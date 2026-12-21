import { request } from "@/utils/request.js";

/**
 * @description 获取IOT分类列表
 */
export function getIotCategoryList() {
    return request.Get("/iot/category/getList", {
        meta: {
            
        }
    });
}


/**
 * @description 获取IOT分类树（含 isLeaf，叶子才可作为产品类目）
 */
export function getIotCategoryTree() {
    return request.Get("/iot/category/tree", {
        meta: {

        }
    });
}

/**
 * @description 获取IOT分类列表（扁平分页）
 */
export function getIotCategoryPageList(data) {
    return request.Post("/iot/category/list",data, {
        meta: {
            
        }
    });
}

/**
 * @description 添加IOT分类
 * @typedef {Object} data
 * @property {string} name 分类名称
 * @property {string} descr 分类描述
 */
export function addIotCategory(data) {
    return request.Post("/iot/category/add", data, {
        meta: {
            
        }
    });
}
/**
 * @description 更新IOT分类
 * @typedef {Object} data
 * @property {string} name 分类名称
 * @property {string} descr 分类描述
 */
export function updateIotCategory(id, data) {
    return request.Post("/iot/category/update", {
        id,
        ...data
    }, {
        meta: {
            
        }
    });
}
/**
 * @description 删除IOT分类
 * @param {number} id 分类ID
 */
export function deleteIotCategory(id) {
    return request.Delete("/iot/category/delete", {}, {
        params: { id }, meta: {
            
        }
    });
}