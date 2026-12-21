import { request } from "@/utils/request.js"

/** 获取广告源列表 */
export function listAdSource(data) {
  return request.Post("/adSource/list", data)
}

/** 创建广告源 */
export function createAdSource(data) {
  return request.Post("/adSource/create", data)
}

/** 更新广告源 */
export function updateAdSource(data) {
  return request.Post("/adSource/update", data)
}

/** 删除广告源 */
export function deleteAdSource(params) {
  return request.Delete("/adSource/delete", {}, { params })
}

/** 获取广告源应用选择器（平台代运营App → 系统版本-区域 两级树，可按 platformType 过滤） */
export function getAdSourceAppGroupOptions(params) {
  return request.Get("/adSource/appGroupOptions", { params })
}
