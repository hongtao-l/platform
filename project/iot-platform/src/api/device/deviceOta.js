import { request } from "@/utils/request.js"

/** 固件来源枚举 */
export const FIRMWARE_SOURCE = {
  FINALIZED: 1,  // 已定版固件
  UPLOAD: 2,     // 直接上传
}

/**
 * @description 获取设备OTA升级记录列表
 * @param {Object} data - { license, search?, page, pageSize }
 */
export function listDeviceOtaRecordAPI(data) {
  return request.Post("/device/ota/list", data, {
    meta: {}
  })
}

/**
 * @description 发起设备固件OTA
 * @param {Object} data - CreateDeviceOtaReq
 */
export function createDeviceOtaAPI(data) {
  return request.Post("/device/ota/create", data, {
    meta: {}
  })
}

/**
 * @description 再次下发设备固件OTA
 * @param {Object} data - { recordId }
 */
export function reDispatchDeviceOtaAPI(data) {
  return request.Post("/device/ota/reDispatch", data, {
    meta: {}
  })
}
