import { useAppStore } from "@/stores/app.js";
import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/**
 * @description 获取固件列表
 * @param {Object} data 请求参数
 * @property {string} data.companyId 企业ID
 * @property {number} data.page 分页页码
 * @property {number} data.pageSize 分页大小
 */
export function getFirmwareListAPI(data) {
    const app = useAppStore();
    return request.Post("/firmware/list", {
        ...data,
        companyId: app.companyId,
        endTime: getEndTimeStamp(data.endTime)
    }, {
        meta: {
            
        }
    });
}

/**
 * @description 添加固件
 * @param {Object} data 提交参数
 */
export function addFirmwareAPI(data) {
    return request.Post("/firmware/add", {
        ...data,
    }, {
        meta: {
            
        }
    });
}

/**
 * @description 更新固件
 * @param {Object} data 提交参数
 */
export function updateFirmwareAPI(data) {
    return request.Post("/firmware/update", {
        ...data,
    }, {
        meta: {
            
        }
    });
}

/**
 * @description 删除固件
 * @param {number} id
 */
export function deleteFirmwareAPI(id) {
    return request.Delete("/firmware/delete", {}, {
        meta: {

        },
        params: {
            id
        }
    });
}

/**
 * @description 删除固件前置检查（是否方案产品、派生数）
 * @param {number} id 固件ID
 */
export function firmwareDeleteCheckAPI(id) {
    return request.Get("/firmware/deleteCheck", { params: { id }, meta: {} })
}

/**
 * @description 获取固件详情
 * @param {number} id 固件ID
 */
export function getFirmwareDetailAPI(id) {
    return request.Get("/firmware/get", {
        meta: {
            
        },
        params: {
            id
        }
    });
}

/**
 * @description 下载固件配置
 * @param {number} id 固件ID
 */
export function downloadFirmwareConfigAPI(id) {
    return request.Get("/firmware/downloadConfig", {
        meta: {
            
        },
        params: {
            id
        }
    });
}


/**
 * @description 获取固件列表（不分页，用于下拉选择）
 * @param {string} companyId 企业ID
 * @param {string} [productId] 产品ID
 */
export function getFirmwareGetListAPI(companyId, productId) {
    return request.Get("/firmware/getList", {
        meta: {
            
        },
        params: {
            companyId,
            productId,
        }
    });
}

/**
 * @description 编辑固件类型
 * @param {Object} data - { id, firmwareType, produceTest?, confirm? }
 */
export function editFirmwareTypeAPI(data) {
    return request.Post("/firmware/editType", data, {
        meta: {}
    })
}

/**
 * @description 编辑整机再测（派生整机再测试：0=无需测试，1=需要测试）
 * @param {Object} data - { id, derivedRetest }
 */
export function editDerivedRetestAPI(data) {
    return request.Post("/firmware/editDerivedRetest", data, {
        meta: {}
    })
}

/**
 * @description 确认固件定版
 * @param {Object} data - { id }
 */
export function firmwareFinalizeAPI(data) {
    return request.Post("/firmware/finalize", data, {
        meta: {  },
    })
}


