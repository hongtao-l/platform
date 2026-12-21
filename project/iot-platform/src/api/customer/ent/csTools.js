import { request } from '@/utils/request.js'

// 智能体工具定义
export function getAgentToolDefs(data = {}) {
  return request.Post('/cs/tool/list', data, { meta: {} })
}
export function getAgentToolCategories() {
  return request.Post('/cs/tool/categories', {}, { meta: {} })
}
export function createAgentToolDef(data) {
  return request.Post('/cs/tool/create', data, { meta: {} })
}
export function getAgentToolDef(id) {
  return request.Post('/cs/tool/detail', { id }, { meta: {} })
}
export function updateAgentToolDef(data) {
  return request.Post('/cs/tool/update', data, { meta: {} })
}
export function deleteAgentToolDef(id) {
  return request.Post('/cs/tool/delete', { id }, { meta: {} })
}
export function getToolCallLogs(agentId, page = 1, pageSize = 20, filters = {}) {
  return request.Post('/cs/tool/callLogs', { agentId, page, pageSize, ...filters }, { meta: {} })
}

// 服务工具
export function getServiceTools() {
  return request.Post('/cs/serviceTool/list', {}, { meta: {} })
}
export function createServiceTool(data) {
  return request.Post('/cs/serviceTool/create', data, { meta: {} })
}
export function updateServiceTool(data) {
  return request.Post('/cs/serviceTool/update', data, { meta: {} })
}
export function deleteServiceTool(id) {
  return request.Post('/cs/serviceTool/delete', { id }, { meta: {} })
}

// 外部 API 配置
export function getExternalAPIConfigs(agentId) {
  return request.Post('/cs/externalApi/list', { agentId }, { meta: {} })
}
export function createExternalAPIConfig(data) {
  return request.Post('/cs/externalApi/create', data, { meta: {} })
}
export function updateExternalAPIConfig(data) {
  return request.Post('/cs/externalApi/update', data, { meta: {} })
}
export function deleteExternalAPIConfig(id) {
  return request.Post('/cs/externalApi/delete', { id }, { meta: {} })
}
export function verifyExternalAPIConfig(id) {
  return request.Post('/cs/externalApi/verify', { id }, { meta: {} })
}
