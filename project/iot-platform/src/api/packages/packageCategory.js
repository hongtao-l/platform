import { request } from "@/utils/request.js"

// 枚举Type:1 套餐
/** 获取套餐分类树 */
export function getPackageCategoryTree() {
    return request.Get("/common/category/tree", {
        params: {
            type: 1
        },
        meta: {  }
    })
}

/** 新增套餐分类 */
export function addPackageCategory(data) {
    return request.Post("/common/category", {
        ...data,
        type: 1
    }, { meta: {  } })
}

/** 更新套餐分类 */
export function updatePackageCategory(data) {
    return request.Put("/common/category", {
        ...data

    }, { meta: {  } })
}

/** 删除套餐分类 */
export function deletePackageCategory(id) {
    return request.Delete(`/common/category/${id}`, { meta: {  } })
}
