import { request } from '@/utils/request.js'

export function getSeatList(data) {
  return request.Post('/cs/ent/seat/list', data, { meta: {} })
}

export function updateSeatStatus(seatId, status) {
  return request.Post('/cs/seat/status', { seatId, status }, { meta: {} })
}

export function getSeatRouting(seatId) {
  return request.Get('/cs/seat/routing', { params: { seatId }, meta: {} })
}

export function updateSeatRouting(seatId, data) {
  return request.Post('/cs/seat/routing', { seatId, ...data }, { meta: {} })
}

export function getSeatAvailableRegions(seatId) {
  return request.Get('/cs/seat/availableRegions', { params: { seatId }, meta: {} })
}

export function getSkillTags() {
  return request.Get('/cs/skillTags', { meta: {} })
}

// 会话标签
export function getSessionTags(data = {}) {
  return request.Post('/cs/sessionTag/list', data, { meta: {} })
}

export function createSessionTag(data) {
  return request.Post('/cs/sessionTag/create', data, { meta: {} })
}

export function updateSessionTag(data) {
  return request.Post('/cs/sessionTag/update', data, { meta: {} })
}

export function deleteSessionTag(id, companyId) {
  return request.Post('/cs/sessionTag/delete', { id, companyId }, { meta: {} })
}

export function getSessionTagStats(data = {}) {
  return request.Post('/cs/sessionTag/stats', data, { meta: {} })
}
