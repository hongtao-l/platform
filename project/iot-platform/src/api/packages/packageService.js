import { request } from "@/utils/request.js"

/**
 * 获取服务类型列表（分页）
 * @param {Object} data - { page, pageSize }
 */
export function getPackageServiceList(params) {
    return request.Get("/package/service/list", { params, meta: {  } })
}

/** 获取服务类型列表 */
export function getPackageServices() {
    return request.Get("/package/service/listAll", { meta: {  } })
}

/**
 * 新增服务类型
 * @param {Object} data - { serviceName, serviceId }
 */
export function addPackageServiceList(data) {
    return request.Post("/package/service", data, { meta: {  } })
}

/**
 * 更新服务类型
 * @param {Object} data - { id, serviceName, serviceId }
 */
export function updatePackageServiceList(data) {
    return request.Put("/package/service", data, { meta: {  } })
}

/**
 * 删除服务类型
 * @param {Number|String} id
 */
export function deletePackageService(id) {
    return request.Delete(`/package/service/${id}`, {  }, { meta: {  } })
}

/**
 * 获取套餐服务详情
 * @param {Number|String} id
 */
export function getPackageService(id) {
    return request.Get(`/package/service/${id}`, { meta: {  } })
}

// ==================== 服务分类 ====================

/** 获取服务分类列表 */
export function getPackageServiceCategoryList() {
    return request.Get("/package/service/category/list", { meta: {} })
}

/** 新增服务分类 */
export function addPackageServiceCategory(data) {
    return request.Post("/package/service/category", data, { meta: {} })
}

/** 更新服务分类 */
export function updatePackageServiceCategory(data) {
    return request.Put("/package/service/category", data, { meta: {} })
}

/** 删除服务分类 */
export function deletePackageServiceCategory(id) {
    return request.Delete(`/package/service/category/${id}`, {}, { meta: {} })
}

/** 批量移动服务到其他分类 */
export function batchMovePackageService(data) {
    return request.Post("/package/service/batchMove", data, { meta: {} })
}
