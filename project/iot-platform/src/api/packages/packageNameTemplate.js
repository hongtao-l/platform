import { request } from "@/utils/request.js"

/** 获取套餐名称模板列表（当前企业，不分页） */
export function getPackageNameTemplateList() {
    return request.Get("/package/nameTemplate/list", { meta: {} })
}

/** 新增套餐名称模板 */
export function addPackageNameTemplate(data) {
    return request.Post("/package/nameTemplate", data, { meta: {} })
}

/** 更新套餐名称模板 */
export function updatePackageNameTemplate(data) {
    const { id, ...body } = data
    return request.Put(`/package/nameTemplate/${id}`, body, { meta: {} })
}

/** 删除套餐名称模板 */
export function deletePackageNameTemplate(id) {
    return request.Delete(`/package/nameTemplate/${id}`, {}, { meta: {} })
}
