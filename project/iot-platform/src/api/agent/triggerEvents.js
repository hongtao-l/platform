import { request } from "@/utils/request.js"

/** 分页查询触发事件列表 */
export function listAgentTriggerEvent(data) {
  return request.Post("/agent/triggerEvent/list", data, { meta: {} })
}

/** 获取触发事件全量列表（Agent配置页-触发事件类型选项） */
export function listAllAgentTriggerEvent() {
  return request.Get("/agent/triggerEvent/all", { meta: {} })
}

/** 批量添加触发事件 */
export function batchAddAgentTriggerEvent(data) {
  return request.Post("/agent/triggerEvent/batch", data, { meta: {} })
}

/** 移除触发事件 */
export function removeAgentTriggerEvent(eventId) {
  return request.Post("/agent/triggerEvent/remove", { eventId }, { meta: {} })
}

/** 查看已应用Agent列表 */
export function getAppliedAgents(eventId) {
  return request.Get("/agent/triggerEvent/appliedAgents", { params: { eventId }, meta: {} })
}
