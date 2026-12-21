import { request } from "@/utils/request.js";

/**
 * @description 创建固件版本测试
 */
export function firmwareTestDispatchAPI(data) {
    return request.Post("/firmware/test/create", data, {
        meta: {
            
        }
    });
}


/**
 * @description 创建固件OTA测试
 */
export function firmwareTestOTADispatchAPI(data) {
    return request.Post("/firmware/test/createOTA",data, {
        meta: {
            
        }
    });
}




/**
 * @description 查询固件测试记录
 */
export function getFirmwareTestListAPI(data) {
    return request.Post("/firmware/test/list", data, {
        meta: {
            
        }
    });
}


/**
 * @description 查询固件OTA测试记录
 */
export function getFirmwareTestOTAListAPI(data) {
    return request.Post("/firmware/test/listOTA", data, {
        meta: {
            
        }
    });
}







/**
 * @description 确认通过固件测试
 */
export function firmwareTestStatusAPI(data) {
    return request.Post("/firmware/updateStatus", data, {
        meta: {
            
        }
    });
}

/**
 * @description 再次下发升级
 * @param {Object} data - { id: 测试记录ID }
 */
export function firmwareTestRetryAPI(data) {
    return request.Post("/firmware/test/dispatch", data, {
        meta: {
            
        }
    });
}

/**
 * @description 再次下发OTA升级
 * @param {Object} data - { id: 测试记录ID }
 */
export function firmwareTestOTARetryAPI(data) {
    return request.Post("/firmware/test/dispatchOTA", data, {
        meta: {
            
        }
    });
}


 


/**
 * @description 追加固件测试设备
 */
export function firmwareTestAppendAPI(data) {
    return request.Post("/firmware/test/append", data, {
        meta: {
            
        }
    });
}

/**
 * @description 追加OTA测试设备
 */
export function firmwareTestOTAAppendAPI(data) {
    return request.Post("/firmware/test/appendOTA", data, {
        meta: {
            
        }
    });
}

/**
 * @description 生成测试 License
 */
export function generateTestLicenseAPI(data) {
    return request.Post("/firmware/testLicense/generate", data, {
        meta: {
            
        }
    });
}

/**
 * @description 获取测试 License 列表
 */
export function getTestLicenseListAPI(params) {
    return request.Get("/firmware/testLicense/list", {
        params,
        meta: {
            
        }
    });
}

/**
 * @description 获取测试 License 余额
 */
export function getTestLicenseBalanceAPI(productId) {
    return request.Get("/firmware/testLicense/balance", {
        params: { productId },
        meta: {
            
        }
    });
}

/**
 * @description 获取固件可用的测试 License 列表
 * @param {number} firmwareId 固件ID
 * @param {number} taskType 任务类型：1-固件测试，2-OTA测试
 */
export function getFirmwareTestLicenseAvailableAPI(firmwareId, taskType) {
    return request.Get("/firmware/testLicense/availableList", {
        params: { firmwareId, taskType },
        meta: {
            
        }
    });
}

/**
 * @description 再次下发测试（增量新记录）
 * @param {Object} data - { testRecordId }
 */
export function reDispatchFirmwareTestAPI(data) {
    return request.Post("/firmware/test/reDispatch", data, {
        meta: {
        }
    });
}
