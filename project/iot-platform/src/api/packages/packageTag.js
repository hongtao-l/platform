import { request } from "@/utils/request.js"

/** 获取套餐描述标签列表 （分页）*/
export function getTagList() {
    return request.Get("/common/label/list", { params: { type: 2 } })
}

/** 获取套餐描述标签列表 （分页）*/
export function getTags() {
    return request.Get("/common/label/all", { params: { type: 2 } })
}

/** 新增套餐描述标签 */
export function addTag(data) {
    return request.Post("/common/label", data)
}

/** 编辑套餐描述标签 */
export function updateTag(data) {
    return request.Put("/common/label", data)
}

/** 删除套餐描述标签 */
export function deleteTag(id) {
    return request.Delete(`/common/label/${id}`)
}
