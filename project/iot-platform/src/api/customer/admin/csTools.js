import { request } from '@/utils/request.js'

// 工具调用日志（智能体监控页使用）
export function getToolCallLogs(agentId, page = 1, pageSize = 20, filters = {}) {
  return request.Post('/cs/tool/callLogs', { agentId, page, pageSize, ...filters }, { meta: {} })
}
