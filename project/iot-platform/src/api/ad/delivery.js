import { request } from "@/utils/request.js"

/** 获取投放总览 */
export function listAdDelivery(data) {
  return request.Post("/adDelivery/list", data)
}

/** 获取分群对应的投放策略 */
export function getAdDeliveryStrategies(params) {
  return request.Get("/adDelivery/strategies", { params })
}
