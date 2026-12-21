import { request } from '@/utils/request.js'

// ---- 智能体 CRUD ----
export function getAgentList(data) {
  return request.Post('/cs/admin/agent/list', data, { meta: {} })
}

export function getAgentDetail(id) {
  return request.Post('/cs/admin/agent/detail', { id }, { meta: {} })
}

export function createAgent(data) {
  return request.Post('/cs/admin/agent/create', data, { meta: {} })
}

export function updateAgent(data) {
  return request.Post('/cs/admin/agent/update', data, { meta: {} })
}

export function deleteAgent(id) {
  return request.Post('/cs/admin/agent/delete', { id }, { meta: {} })
}

export function generateAgentApiKey(id) {
  return request.Post('/cs/agent/apiKey/generate', { id }, { meta: {} })
}

// ---- 推荐问题 ----
export function getSuggestedQuestions(agentId) {
  return request.Post('/cs/agent/suggestedQuestions/list', { id: agentId }, { meta: {} })
}

export function saveSuggestedQuestions(agentId, questions) {
  return request.Post('/cs/agent/suggestedQuestions/save', { agentId, questions }, { meta: {} })
}

// ---- 多语言 ----
export function getAgentI18nList(agentId) {
  return request.Post('/cs/agent/i18n/list', { id: agentId }, { meta: {} })
}

export function saveAgentI18n(data) {
  return request.Post('/cs/agent/i18n/save', data, { meta: {} })
}

export function deleteAgentI18n(agentId, language) {
  return request.Post('/cs/agent/i18n/delete', { agentId, language }, { meta: {} })
}

// ---- 工具 ----
export function getAgentTools(agentId) {
  return request.Post('/cs/admin/agent/tool/list', { id: agentId }, { meta: {} })
}

export function bindAgentTool(agentId, toolId) {
  return request.Post('/cs/admin/agent/tool/bind', { agentId, toolId }, { meta: {} })
}

export function unbindAgentTool(agentId, toolId) {
  return request.Post('/cs/admin/agent/tool/unbind', { agentId, toolId }, { meta: {} })
}

// ---- 共享 ----
export function getAgentShares(agentId) {
  return request.Post('/cs/agent/share/list', { id: agentId }, { meta: {} })
}

export function createAgentShare(agentId, userId) {
  return request.Post('/cs/agent/share/create', { agentId, userId }, { meta: {} })
}

export function deleteAgentShare(agentId, userId) {
  return request.Post('/cs/agent/share/delete', { agentId, userId }, { meta: {} })
}

// ---- 审计 ----
export function getAgentAuditLogs(agentId, page = 1, pageSize = 20) {
  return request.Post('/cs/agent/auditLog/list', { agentId, page, pageSize }, { meta: {} })
}

// ---- 区域回调 ----
export function getAgentCallbacks(agentId) {
  return request.Post('/cs/agent/callbackConfig/list', { id: agentId }, { meta: {} })
}

export function saveAgentCallbacks(agentId, configs) {
  return request.Post('/cs/agent/callbackConfig/save', { agentId, configs }, { meta: {} })
}

// ---- 回调日志 / 测试 ----
export function getCallbackLogs(agentId, status, page = 1, pageSize = 20) {
  return request.Post('/cs/agent/callbackLog/list', { agentId, status, page, pageSize }, { meta: {} })
}

export function testAgentCallback(agentId, regionCode = 'cn') {
  return request.Post('/cs/agent/callback/test', { agentId, regionCode }, { meta: {} })
}

// ---- 会话查看 ----
export function getConversations(agentId, status, page = 1, pageSize = 20) {
  return request.Post(`/cs/chat/${agentId}/conversations`, { status, page, pageSize }, { meta: {} })
}

export function getConversationMessages(agentId, sessionId) {
  return request.Post(`/cs/chat/${agentId}/conversations/messages`, { sessionId }, { meta: {} })
}

// ---- 平台模板 ----
export function syncAgentTemplate(agentId, companyIds) {
  return request.Post('/cs/agent/template/sync', { agentId, companyIds }, { meta: {} })
}

export function getSyncedCompanies(agentId) {
  return request.Post('/cs/agent/template/syncedCompanies', { id: agentId }, { meta: {} })
}

export function unsyncAgentTemplate(agentId, companyId) {
  return request.Post('/cs/agent/template/unsync', { agentId, companyId }, { meta: {} })
}

// ---- 测试对话 ----
export function testAgentChat(agentId, content) {
  return request.Post('/cs/agent/testChat', { agentId, content }, { meta: {} })
}

export function clearAgentTestChat(agentId) {
  return request.Post('/cs/agent/testChat/clear', { agentId }, { meta: {} })
}
