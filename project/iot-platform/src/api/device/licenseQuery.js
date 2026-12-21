import { request } from "@/utils/request.js";

export function batchQueryLicense(licenses) {
  return request.Post("/device/license/batchQuery", { licenses }, {
    meta: {

    },
  });
}

/**
 * @description 获取License列表（分页+筛选）
 */
export function getLicenseList(params) {
  return request.Get("/device/license/list", {
    params,
    meta: {}
  });
}

/**
 * @description 导出License列表（CSV）
 */
export function exportLicenseList(params) {
  return request.Get("/device/license/export", {
    params,
    meta: {},
    timeout: 40000,
  });
}
