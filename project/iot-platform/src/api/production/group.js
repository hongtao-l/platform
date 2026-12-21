import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";

/**
 * @description 分组设置为默认
 */
export function groupSetDefaultAPI(id) {
    return request.Post("/produce/testGroup/setDefault", { id }, {
        meta: {
            
        }
    });
}


/**
 * @description 删除分组
 */
export function groupDeleteAPI(id) {
    return request.Delete(`/produce/testGroup/${id}`, {}, {
        meta: {
            
        }
    });
}



/**
 * @description 添加分组
 */
export function groupAddAPI(data) {
    return request.Post(`/produce/testGroup`, data, {
        meta: {
            
        }
    });
}

/**
 * @description 修改分组
 */
export function groupUpdateAPI(data) {
    return request.Put(`/produce/testGroup`, data, {
        meta: {
            
        }
    });
}




/**
 * @description 查询分组列表(不分页)
 */
export function getGroupListAllAPI(params) {
    return request.Get("/produce/testGroup/baseList", {
        params,
        meta: {
            
        }
    });
}

/**
 * @description 查询平台产测分组树（企业->分组，仅平台用户）
 */
export function getProduceTestGroupPlatformTreeAPI() {
    return request.Get("/produce/testGroup/platformTree", {
        meta: {}
    });
}