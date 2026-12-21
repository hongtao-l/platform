import { request } from '@/utils/request.js'

export function getSeatPerformance(data) {
  return request.Post('/cs/ent/stats/seatPerformance', data, { meta: {} })
}

export function getCloseRate(data) {
  return request.Post('/cs/ent/stats/closeRate', data, { meta: {} })
}

export function getKnowledgeStats(data) {
  return request.Post('/cs/ent/stats/knowledge', data, { meta: {} })
}

export function getSeatGroupInbound(data) {
  return request.Post('/cs/ent/stats/seatGroupInbound', data, { meta: {} })
}

export function getRatingDistribution(data) {
  return request.Post('/cs/stats/ratingDistribution', data, { meta: {} })
}

export function getAuditSessions(data) {
  return request.Post('/cs/stats/auditSessions', data, { meta: {} })
}

export function getContentFilterLogs(data) {
  return request.Post('/cs/stats/contentFilterLogs', data, { meta: {} })
}

export function getSessionList(data) {
  return request.Post('/cs/ent/stats/sessions', data, { meta: {} })
}

export function getAvailableSeats(data) {
  return request.Post('/cs/ent/stats/availableSeats', data, { meta: {} })
}

export function getDashboardOverview(data) {
  return request.Post('/cs/stats/dashboardOverview', data, { meta: {} })
}

// 看板深化
export function getOnlineDuration(data) {
  return request.Post('/cs/stats/onlineDuration', data, { meta: {} })
}
export function getOnlineRate(data) {
  return request.Post('/cs/stats/onlineRate', data, { meta: {} })
}
export function getEfficiency(data) {
  return request.Post('/cs/stats/efficiency', data, { meta: {} })
}
export function getSatisfaction(data) {
  return request.Post('/cs/stats/satisfaction', data, { meta: {} })
}
export function getAgentEfficiency(data) {
  return request.Post('/cs/stats/agentEfficiency', data, { meta: {} })
}
export function getResolutionDistribution(data) {
  return request.Post('/cs/stats/resolutionDistribution', data, { meta: {} })
}
export function getAIPerformance(data) {
  return request.Post('/cs/stats/aiPerformance', data, { meta: {} })
}
export function getSessionTrend(data) {
  return request.Post('/cs/stats/sessionTrend', data, { meta: {} })
}
export function getHourlyDistribution(data) {
  return request.Post('/cs/stats/hourlyDistribution', data, { meta: {} })
}
export function getStatsReport(data) {
  return request.Post('/cs/stats/report', data, { meta: {} })
}

export function getEscalationReasons(data) {
  return request.Post('/cs/stats/escalationReasons', data, { meta: {} })
}

export function getRegionDetail(data) {
  return request.Post('/cs/dashboard/regionDetail', data, { meta: {} })
}

export function assignSession(sessionId, seatId) {
  return request.Post('/cs/ent/session/assign', { sessionId, seatId }, { meta: {} })
}

// 平台会话监控
export function getCsSessions(data) {
  return request.Post('/cs/ent/stats/sessions', data, { meta: {} })
}

export function getCsAvailableSeats(data) {
  return request.Post('/cs/ent/stats/availableSeats', data, { meta: {} })
}

// 企业端会话消息（企业上下文，无需 companyId）
export function getCsSessionMessages(data) {
  return request.Post('/cs/stats/auditSessions/messages', data, { meta: {} })
}

// 排队配置（enterprises.config_json.queue_config）
export function getQueueConfig(data = {}) {
  return request.Post('/cs/ent/stats/queueConfig', data, { meta: {} })
}
export function saveQueueConfig(data) {
  return request.Post('/cs/ent/stats/queueConfig/save', data, { meta: {} })
}
