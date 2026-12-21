
import { request } from "@/utils/request.js";


/**
 * @description 删除产测账号
 */
export function deleteAccountAPI(id) {
    return request.Delete(`/produce/testAccount/${id}`, {}, {
        meta: {
            
        }
    });
}






/**
 * @description 获取产测列表
 */
export function getAccountListAPI(params) {
    return request.Get("/produce/testAccount/list", {
        params,
        meta: {
            
        }
    });
}
/**
 * @description 新增产测账号
 */
export function addAccountAPI(data) {
    return request.Post("/produce/testAccount", {
        ...data
    }, {
        meta: {
            
        }
    });
}


/**
 * @description 修改产测账号状态
 */
export function updateAccountAPI(data) {
    return request.Put("/produce/testAccount", {
        ...data
    }, {
        meta: {
            
        }
    });
}

/**
 * @description 批量移动产测账号到分组
 */
export function batchMoveAccountAPI(data) {
    return request.Post("/produce/testAccount/batchMoveGroup", {
        ...data
    }, {
        meta: {
            
        }
    });
}





