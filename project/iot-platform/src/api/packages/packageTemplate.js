import { request } from "@/utils/request.js"



/** 根据服务时长获取套餐模板列表 */
export function getPackageTemplateList(params) {
    return request.Get("/package/template/listAll", { params })
}

/** 获取套餐模板详情 */
export function getPackageTemplateDetail(templateId) {
    return request.Get(`/package/template/${templateId}`, { meta: {  } })
}

/**
 * 获取模板管理列表（分页）
 * @param {Object} params - { page, pageSize, name, templateId, serviceId }
 */
export function getTemplateManageList(params) {
    return request.Get("/package/template/list", { params, meta: {  } })
}

/**
 * 导出模板管理列表（CSV，按当前搜索条件导出全量）
 * @param {Object} params - { name, id, serviceId }
 */
export function exportTemplateManageList(params) {
    return request.Get("/package/template/export", {
        params,
        meta: { requestType: "blob" },
    })
}

/** 新增模板 */
export function addTemplate(data) {
    return request.Post("/package/template", data, { meta: {  } })
}

/** 更新模板 */
export function updateTemplate(data) {
    return request.Put("/package/template", data, { meta: {  } })
}

/** 删除模板 */
export function deleteTemplate(templateId) {
    return request.Delete(`/package/template/${templateId}`, {}, { meta: {  } })
}


/** 更新模板状态（对企业开放） */
export function updateTemplateStatus(data) {
    return request.Post("/package/template/status", data, { meta: {  } })
}

/** 获取生效时长列表 */
export function getDurationList(applicationDirection) {
    return request.Get("/package/template/durationList", { params: { applicationDirection } })
}
