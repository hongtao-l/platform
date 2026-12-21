import { request } from "@/utils/request.js"

/** 查询可转移套餐服务列表 GET /package/transfer/services */
export function getTransferablePackages(params) {
  return request.Get("/package/transfer/services", { params, meta: {} })
}

/** 执行套餐转移 POST /package/transfer/execute */
export function executeTransfer(data) {
  return request.Post("/package/transfer/execute", data, { meta: {} })
}

/** 获取转移记录列表 GET /package/transfer/records */
export function getTransferRecords(params) {
  return request.Get("/package/transfer/records", { params, meta: {} })
}
