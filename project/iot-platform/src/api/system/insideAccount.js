
import { request } from "@/utils/request.js";

// 查询内部账号分页列表
export function listSubAccount(data) {
    return request.Post("/account/ListSubAccount", data, {
        meta: {
            
        }
    });
}
// 创建内部账号
export function createSubAccount(data) {
    return request.Post("/account/createSubAccount", data, {
        meta: {
            
        }
    });
}

// 修改内部账号
export function updateSubAccount(data) {
    return request.Post("/account/updateSubAccount", data, {
        meta: {
            
        }
    });
}

// 批量修改账号角色（仅支持同一企业、相同账号类型的账号）
export function batchUpdateSubAccountRole(data) {
    return request.Post("/account/batchUpdateRole", data, {
        meta: {

        }
    });
}

// 删除内部账号
export function deleteSubAccount(id) {
    return request.Delete(`/account/deleteSubAccount/${id}`, {
        meta: {
            
        }
    });
}
// 获取内部账号
export function getSubAccount(id) {
    return request.Get(`/account/detail/${id}`, {
        meta: {
            
        }
    });
}

// 修改密码
export function resetSubAccountPassword(data) {
    return request.Post('/account/resetPassword', data, {
        meta: {
            
        },
    })
}
