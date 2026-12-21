import { request } from "@/utils/request.js"

/** 获取套餐描述标签列表 （分页）*/
export function getDescTagList() {
    return request.Get("/common/label/list", { params: { type: 1 } })
}

/** 获取套餐描述标签列表 （分页）*/
export function getDescTags() {
    return request.Get("/common/label/all", { params: { type: 1 } })
}

/** 新增套餐描述标签 */
export function addDescTag(data) {
    return request.Post("/common/label", data)
}

/** 编辑套餐描述标签 */
export function updateDescTag(data) {
    return request.Put("/common/label", data)
}

/** 删除套餐描述标签 */
export function deleteDescTag(id) {
    return request.Delete(`/common/label/${id}`)
}
