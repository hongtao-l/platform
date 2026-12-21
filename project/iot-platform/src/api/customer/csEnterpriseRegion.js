import { request } from '@/utils/request.js'

export function getEnterpriseRegions(data) {
  return request.Post('/cs/enterprise/regions/list', data, { meta: {} })
}

export function saveEnterpriseRegions(data) {
  return request.Post('/cs/enterprise/regions/save', data, { meta: {} })
}

export function checkEnterpriseRegionRemoval(data) {
  return request.Post('/cs/enterprise/regions/removeCheck', data, { meta: {} })
}

export function fullSyncRegion(data) {
  return request.Post('/cs/enterprise/regions/fullSync', data, { meta: {} })
}

export function getEnterpriseRegionSyncStatus(data) {
  return request.Post('/cs/enterprise/regions/syncStatus', data, { meta: {} })
}

export function getEnterpriseConfig(data) {
  return request.Post('/cs/enterprise/config/get', data, { meta: {} })
}

export function saveEnterpriseConfig(data) {
  return request.Post('/cs/enterprise/config/save', data, { meta: {} })
}
