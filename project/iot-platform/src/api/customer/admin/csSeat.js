import { request } from '@/utils/request.js'

export function getSkillTags() {
  return request.Get('/cs/skillTags', { meta: {} })
}

// 平台坐席管理
export function getCsAdminSeatList(data) {
  return request.Post('/cs/admin/seat/list', data, { meta: {} })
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
