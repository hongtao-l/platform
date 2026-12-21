import { getEndTimeStamp } from "@/utils/index.js"
import { request } from "@/utils/request.js"

/**
 * 获取套餐配置列表（分页）
 */
export function getPackageList(data) {
    return request.Get("/package/list", {
        params: { ...data, endTime: getEndTimeStamp(data.endTime) },
        meta: {}
    })
}

/**
 * 创建套餐
 */
export function addPackage(data) {
    return request.Post("/package", data, { meta: {} })
}

/**
 * 更新套餐
 */
export function updatePackageList(data) {
    return request.Put("/package", data, {

        meta: {}
    })
}

/**
 * 更新套餐状态
 */
export function updatePackageStatus(data) {
    return request.Post("/package/status", data, {

        meta: {}
    })
}
/**
 * 获取套餐详情
 */
export function getPackageDetail(packageId) {
    return request.Get(`/package/${packageId}`, { meta: {} })
}


/**
 * 查询套餐列表 - 不分页
 * @param {Object} params - { appId?, status?, categoryId?, ... }
 */
export function getAllPackages(companyId) {
    return request.Get("/package/listAll", {
        params: companyId ? { companyId } : {},
        meta: {}
    })
}

/**
 * 删除套餐
 */
export function deletePackage(packageId) {
    return request.Delete(`/package/${packageId}`, {}, { meta: {} })
}

/**
 * 移动套餐分类
 * @param {Object} data - { packageIds: string[], categoryId: number }
 */
export function movePackageCategory(data) {
    return request.Post("/package/batchMoveCategory", data, { meta: {} })
}




/**
 * 获取区域定价模板列表（当前企业，不分页）
 */
export function getRegionalPriceTemplateList() {
    return request.Get("/package/regionalPriceTemplate/list", { meta: {} })
}

/**
 * 另存区域定价模板
 * @param {Object} data - { name, pricingType: 'nonSub' | 'sub', regionalPricing: { defaultPriceUsd, overrides } }
 */
export function addRegionalPriceTemplate(data) {
    return request.Post("/package/regionalPriceTemplate", data, { meta: {} })
}

/**
 * 更新区域定价模板
 * @param {Object} data - { id, name, pricingType, regionalPricing: { defaultPriceUsd, overrides } }
 */
export function updateRegionalPriceTemplate(data) {
    const { id, ...body } = data
    return request.Put(`/package/regionalPriceTemplate/${id}`, body, { meta: {} })
}

/**
 * 删除区域定价模板
 * @param {Number|String} id - 模板ID
 */
export function deleteRegionalPriceTemplate(id) {
    return request.Delete(`/package/regionalPriceTemplate/${id}`, {}, { meta: {} })
}

/**
 * @description 获取套餐底价
 */
export function getPackagePriceAPI(packageId) {
    return request.Get(`/package/basePrice/${packageId}`, {
        meta: {

        },
    });
}



/**
 * 导出套餐列表（CSV，按当前筛选条件导出全量）
 * @param {Object} params - { name, packageId, applicationDirection, releaseArea, releaseOpsPosition, appCode }
 */
export function exportPackageList(params) {
    return request.Get("/package/export", {
        params,
        meta: { requestType: "blob" },
    })
}
