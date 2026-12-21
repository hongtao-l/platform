import { request } from "@/utils/request.js"

/** ========== 用户白名单 ========== */
export function listAdWhitelistUser(data) {
  return request.Post("/adWhitelist/user/list", data)
}
export function addAdWhitelistUser(data) {
  return request.Post("/adWhitelist/user/add", data)
}
export function deleteAdWhitelistUser(params) {
  return request.Delete("/adWhitelist/user/delete", {}, { params })
}

/** ========== 产品白名单 ========== */
export function listAdWhitelistProduct(data) {
  return request.Post("/adWhitelist/product/list", data)
}
export function addAdWhitelistProduct(data) {
  return request.Post("/adWhitelist/product/add", data)
}
export function deleteAdWhitelistProduct(params) {
  return request.Delete("/adWhitelist/product/delete", {}, { params })
}

/** ========== 设备白名单 ========== */
export function listAdWhitelistDevice(data) {
  return request.Post("/adWhitelist/device/list", data)
}
export function addAdWhitelistDevice(data) {
  return request.Post("/adWhitelist/device/add", data)
}
export function deleteAdWhitelistDevice(params) {
  return request.Delete("/adWhitelist/device/delete", {}, { params })
}
