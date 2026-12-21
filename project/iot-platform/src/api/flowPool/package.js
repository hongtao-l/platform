import { request } from "@/utils/request.js";

/** 流量套餐分页列表 */
export function getPackageList(data) {
    return request.Post("/flowPool/package/list", data, {
        meta: {},
    });
}

/** 套餐详情（编辑回显） */
export function getPackageDetail(id) {
    return request.Get(`/flowPool/package/${id}`, {
        meta: {},
    });
}

/** 新增/编辑套餐 */
export function savePackage(data) {
    return request.Post("/flowPool/package/save", data, {
        meta: {},
    });
}

/** 上架/下架 */
export function updatePackageStatus(data) {
    return request.Post("/flowPool/package/status", data, {
        meta: {},
    });
}

/** 删除套餐（仅已下架） */
export function deletePackage(id) {
    return request.Delete(`/flowPool/package/${id}`, {}, {
        meta: {},
    });
}

/** 赠送套餐下拉（含已下架） */
export function getPackageOptions() {
    return request.Get("/flowPool/package/options", {
        meta: {},
    });
}

/** 可切换企业列表（存在套餐的企业 + 鹤梦平台） */
export function getPackageCompanies() {
    return request.Get("/flowPool/package/companies", {
        meta: {},
    });
}

/** 目标企业的卡商下拉（仅关联流量池） */
export function getMerchantOptions(params) {
    return request.Get("/flowPool/package/merchant/options", {
        params,
        meta: {},
    });
}

/** 投放 App 树 + 支付账户 */
export function getAppTree(params) {
    return request.Get("/flowPool/package/appTree", {
        params,
        meta: {},
    });
}

/** 套餐分类树（type=2） */
export function getCategoryTree(params) {
    return request.Get("/flowPool/package/category/tree", {
        params,
        meta: {},
    });
}

/** 新增/编辑套餐分类 */
export function saveCategory(data) {
    return request.Post("/flowPool/package/category/save", data, {
        meta: {},
    });
}

/** 启用/停用套餐分类 */
export function updateCategoryStatus(data) {
    return request.Post("/flowPool/package/category/status", data, {
        meta: {},
    });
}

/** 删除套餐分类 */
export function deleteCategory(id) {
    return request.Delete(`/flowPool/package/category/${id}`, {}, {
        meta: {},
    });
}
