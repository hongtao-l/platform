import { request } from "@/utils/request.js";

/** 查询 unique_id-License 映射列表 */
export function getUniqueIdLicenseList(params) {
    return request.Get("/device/uniqueIdLicense/list", { params, meta: {} });
}

/** 导出 unique_id-License 映射（CSV，返回 Blob） */
export function exportUniqueIdLicenseList(params) {
    return request.Get("/device/uniqueIdLicense/export", {
        params,
        meta: { requestType: "blob" },
        timeout: 60000,
    });
}

/** 预检 unique_id 文件（解析 + 企业内查重） */
export function checkUniqueIdLicense(data) {
    return request.Post("/device/uniqueIdLicense/check", data, { meta: {} });
}

/** 导入 unique_id 生成 License */
export function importUniqueIdLicense(data) {
    return request.Post("/device/uniqueIdLicense/import", data, { meta: {} });
}
