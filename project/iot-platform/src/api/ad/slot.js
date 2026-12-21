import { request } from "@/utils/request.js"

/** 获取广告位列表 */
export function listAdSlot(data) {
  return request.Post("/adSlot/list", data)
}

/** 创建广告位 */
export function createAdSlot(data) {
  return request.Post("/adSlot/create", data)
}

/** 更新广告位 */
export function updateAdSlot(data) {
  return request.Post("/adSlot/update", data)
}

/** 删除广告位 */
export function deleteAdSlot(params) {
  return request.Delete("/adSlot/delete", {}, { params })
}
