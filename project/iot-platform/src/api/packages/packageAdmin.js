import { getEndTimeStamp } from "@/utils/index.js"
import { request } from "@/utils/request.js"

/**
 * 获取超管开关套餐记录列表（分页）
 * @param {Object} data - { page, pageSize, batchNo, searchKey, deviceCompanyType, deviceCompanyName, packageCompanyType, packageCompanyName, startTime, endTime }
 */
export function getAdminRecordList(params) {
    return request.Get("/package/open/list", {
        params: {
            ...params,
            endTime: getEndTimeStamp(params.endTime)
        }
    })
}

/**
 * 获取批次详情明细列表（分页）
 * @param {Object} data - { batchNo, searchKey, page, pageSize }
 */
export function getBatchDetailList(data) {
    return request.Post("/packageAdmin/batch/detail", data)
}

/**
 * 超管开通套餐
 * @param {Object} data
 */
export function adminOpenPackage(data) {
    return request.Post("/packageAdmin/open", data)
}

/**
 * 查询设备信息及有效套餐（关闭套餐用）
 * @param {Object} data - { closeType, identType, identValue, page, pageSize }
 */
export function queryDevicePackages(params) {
    return request.Get("/package/close/devicePackage/list", { params })
}

/**
 * 查询设备信息及有效套餐 - PaaS原始字段全量透传（关闭套餐用）
 * @param {Object} data - { license/did, page, pageSize }
 */
export function queryDevicePackagesRaw(params) {
    return request.Get("/package/close/devicePackage/rawList", { params })
}

/**
 * 查询用户信息及有效套餐（关闭套餐用）
 * @param {Object} data - { closeType, identType, identValue, page, pageSize }
 */
export function queryUserPackages(params) {
    return request.Get("/package/close/userPackage/list", { params })
}


/**
 * 批量关闭设备套餐
 * @param {Object} data - { packageIds, identValue, identType }
 */
export function batchCloseDevicePackage(data) {
    return request.Post("/package/close/devicePackage", data)
}

/**
 * 批量关闭用户套餐
 * @param {Object} data - { packageIds, identValue, identType }
 */
export function batchCloseUserPackage(data) {
    return request.Post("/package/close/userPackage", data)
}

/**
 * 取消开通（撤回待开通明细），ids 为空表示批次级撤回
 * @param {Object} data - { serialNumber, ids }
 */
export function cancelPackageOpen(data) {
    return request.Post("/package/open/cancel", data)
}
