

import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

export function getUserAddList(params) {
    return request.Get("/device/userBindRecord/list", {
        params,
        meta: {
            
        }
    })
}



export function getDeviceCardBindList(params) {
    return request.Get("/device/cardBindRecord/list", {
        params,
        meta: {
            
        }
    })
}


export function getDevice4GOrderList(params) {
    return request.Get("/device/cardOrder/list", {
        params,
        meta: {
            
        }
    })
}


export function getDevicePackageList(params) {
    return request.Get("/device/packageOrder/list", {
        params,
        meta: {
            
        }
    })
}

export function getDeviceSaaSBinding(license) {
    return request.Get(`/device/saasBinding/${license}`, {
        meta: {
            notMessage: true,
        }
    })
}

export function getDeviceInfo(license) {
    return request.Get(`/device/detail/${license}`, {
        meta: {
            notMessage: true, // 跳过全局错误弹窗，由页面自行处理404
        }
    })
}
export function getDevStatistics() {
    return request.Get("/device/statistics", {
        meta: {
            
        }
    })
}

export function getDevList(params) {
    return request.Get("/device/list", {
        params: {
            ...params,
            firstBindEndTime: getEndTimeStamp(params.firstBindEndTime),
            recentBindEndTime: getEndTimeStamp(params.recentBindEndTime),
        },
        meta: {
            
        }
    })
}


export function getDeviceOnlineRecordList(params) {
    return request.Get("/device/onlineRecord/list", {
        params,
        meta: {
            
        }
    })
}