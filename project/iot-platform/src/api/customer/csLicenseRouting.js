import { request } from '@/utils/request.js'

export function getMappingList(data) {
  return request.Post('/cs/license/mapping/list', data, { meta: {} })
}

export function createMapping(data) {
  return request.Post('/cs/license/mapping/create', data, { meta: {} })
}

export function updateMapping(data) {
  return request.Post('/cs/license/mapping/update', data, { meta: {} })
}

export function deleteMapping(data) {
  return request.Post('/cs/license/mapping/delete', data, { meta: {} })
}

export function importMappings(data) {
  return request.Post('/cs/license/mapping/import', data, { meta: {} })
}

export function getSeatGroupOptions(data) {
  return request.Post('/cs/license/seatGroup/list', data, { meta: {} })
}

export function simulateRouting(data) {
  return request.Post('/cs/license/simulate', data, { meta: {} })
}

export function getAuditLogs(data) {
  return request.Post('/cs/license/auditLog/list', data, { meta: {} })
}
