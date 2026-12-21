import { request } from "@/utils/request.js"

/** 获取策略列表 */
export function listAdStrategy(data) {
  return request.Post("/adStrategy/list", data)
}

/** 获取策略详情 */
export function getAdStrategyDetail(params) {
  return request.Get("/adStrategy/detail", { params })
}

/** 创建策略 */
export function createAdStrategy(data) {
  return request.Post("/adStrategy/create", data)
}

/** 更新策略 */
export function updateAdStrategy(data) {
  return request.Post("/adStrategy/update", data)
}

/** 删除策略 */
export function deleteAdStrategy(params) {
  return request.Delete("/adStrategy/delete", {}, { params })
}

/** 获取策略关联App选择器（平台代运营App → 系统版本-区域 两级树，可按 platformType 过滤） */
export function getAdStrategyAppOptions(params) {
  return request.Get("/adStrategy/appOptions", { params })
}

/** 获取策略广告位选项（返回全部广告位及其下全部广告源，广告源带出关联 appIds） */
export function getAdStrategySlotOptions(data) {
  return request.Post("/adStrategy/slotOptions", data)
}

/** 获取策略分群选项（按已勾选 appIds 查可用分群及占用状态） */
export function getAdStrategySegmentOptions(data) {
  return request.Post("/adStrategy/segmentOptions", data)
}

/** 获取默认策略配置（iOS/Android 两个平台） */
export function getAdDefaultStrategy() {
  return request.Get("/adDefaultStrategy/detail")
}

/** 保存默认策略配置（整包覆盖 iOS/Android） */
export function saveAdDefaultStrategy(data) {
  return request.Post("/adDefaultStrategy/save", data)
}

