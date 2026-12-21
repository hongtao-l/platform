

import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

// 运维列表
export function getOperationTaskList(params) {
    return request.Get("/device/operationTask/list", {
        params: {
            ...params,
            endTime: getEndTimeStamp(params.endTime)
        },
        meta: {
            
        }
    })
}



// 运维详情
export function getOperationTask(id) {
    return request.Get(`/device/operationTask/${id}`, {
        meta: {
            
        }
    })
}



// 导出
export function exportOperationTaskList(params) {
    return request.Get("/device/operationTask/export", {
        params,
        meta: {
            
        }
    })
}


// 运维任务中的设备列表
export function getOperationTaskDeviceList(params) {
    return request.Get("/device/operationTask/deviceList", {
        params,
        meta: {
            
        }
    })
}



// 运维任务中的设备列表
export function operationTaskReissued(data) {
    return request.Post("/device/operationTask/status", data, {
        meta: {
            
        }
    })
}



// 运维任务中的设备列表
export function operationTaskDelete(id) {
    return request.Delete(`/device/operationTask/${id}`, {}, {
        meta: {
            
        }
    })
}



// 运维任务中的设备列表
export function operationTaskAdd(data) {
    return request.Post("/device/operationTask", data, {
        meta: {
            
        }
    })
}

// 设备处理进度明细
export function getOperationTaskDeviceProcessDetail(params) {
    return request.Get("/device/operationTask/deviceProcessDetail", {
        params,
        meta: {
            
        }
    })
}


