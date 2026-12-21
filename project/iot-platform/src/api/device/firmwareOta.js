import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";
import dayjs from "dayjs";

// 获取固件上传列表
export function getFirmwareUpgradeListAPI(params) {
    return request.Get("/device/otaTask/list", {
        params,
        meta: {
            
        }
    });
}

// 新建固件上传
export function addFirmwareUpgradeAPI(data) {
    const app = useAppStore();
    return request.Post("/device/otaTask", {
        companyId: app.companyId,
        ...data
    }, {
        meta: {
            
        }
    });
}

// 校验指定设备范围的 License 是否归属于所选产品
export function checkOtaTaskLicenseAPI(data) {
    return request.Post("/device/otaTask/checkLicense", data, {
        meta: {

        }
    });
}

// 预估 OTA 任务覆盖设备数（全部设备 / 指定区域，数仓只读）
export function estimateOtaTaskDeviceCountAPI(data) {
    return request.Post("/device/otaTask/estimateDeviceCount", data, {
        meta: {

        }
    });
}

// 编辑固件上传
export function updateFirmwareUpgradeAPI(data) {
    return request.Put("/device/otaTask", data, {
        meta: {
            
        }
    });
}

// 删除固件上传
export function deleteFirmwareUpgradeAPI(id) {
    return request.Delete(`/device/otaTask/${id}`, {}, {
        meta: {
            
        }
    });
}

// 固件升级详情
export function getFirmwareUpgradeAPI(id) {
    return request.Get(`/device/otaTask/${id}`, {
        meta: {
            
        }
    });
}

// 固件升级详情
export function getFirmwareUpgradeDetailAPI(params) {
    return request.Get(`/device/otaTask/deviceUpgradeDetail`, {
        params,
        meta: {
            
        }
    });
}





// 发布升级
export function firmwareUpgradeReleaseAPI(id, status) {
    return request.Post(`/device/otaTask/status`, { id, status }, {
        meta: {
            
        }
    });
}







// 获取区域
export function getRegionListAPI(productId) {
    return request.Get("/firmware/firmwareUpgrade/regionList", {
        params: { productId }, meta: {
            
        }
    });
}



// 设备升级明细
export function getDeviceUpgradeStatistics(id) {
    return request.Get("/device/otaTask/statistics", {
        params: {
            id,
        },
        meta: {
            
        }
    });
}



// 设备升级明细
export function getDeviceUpgradeBarStatistics(id) {
    const startTime = dayjs().subtract(15, 'day').startOf('day').unix();
    const endTime = dayjs().endOf('day').unix();
    return request.Get("/device/otaTask/barStatistics", {
        params: {
            id,
            endTime,
            startTime
        },
        meta: {
            
        }
    });
}

// 设备升级明细
export function getDeviceUpgradeList(data) {
    return request.Get("/device/otaTask/deviceList", {
        params: {
            ...data
        },
        meta: {
            
        }
    });
}


