

import { request } from "@/utils/request.js";

export function getDeviceGroupList(params) {
    return request.Get("/device/group/list", {
        params,
        meta: {
            
        }
    })
}

export function getDeviceGroupInfo(id) {
    return request.Get(`/device/group/${id}`, {
        meta: {
            
        }
    })
}


export function deleteDeviceGroup(id) {
    return request.Delete(`/device/group/${id}`, {}, {
        meta: {
            
        }
    })
}

export function editDeviceGroupName(data) {
    return request.Put(`/device/group`, data, {
        meta: {
            
        }
    })
}

export function addDeviceGroup(data) {
    return request.Post(`/device/group`, data, {
        meta: {
            
        }
    })
}

export function getDeviceGroupDeviceList(params) {
    return request.Get("/device/groupDevice/list", {
        params,
        meta: {
            
        }
    })
}



export function getGroupTreeList(params) {
    return request.Get("/device/group/treeList", {
        params,
        meta: {
            
        }
    })
}

/**
 * @description 更新分组列表
 */
export function updateGroupList(data) {
    return request.Post("/device/group/updateList", data, {
        meta: {
            
        }
    })
}
