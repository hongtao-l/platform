import { request } from "@/utils/request.js"

/** 获取套餐分类列表 */
export function getPackageCategoryList() {
    return request.Get("/package/category/list", {
        meta: {  }
    })
}

/** 创建套餐分类 */
export function addPackageLabelCategory(data) {
    return request.Post("/package/category", data, {
        meta: {  }
    })
}

/** 更新套餐分类 */
export function updatePackageLabelCategory(data) {
    return request.Put("/package/category", data, {
        meta: {  }
    })
}

/** 删除套餐分类 */
export function deletePackageLabelCategory(id) {
    return request.Delete(`/package/category/${id}`, {}, {
        meta: {  }
    })
}
