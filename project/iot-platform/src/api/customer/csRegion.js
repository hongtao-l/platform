import { request } from '@/utils/request.js'

export function getRegionList(data) {
  return request.Post('/cs/region/list', data, { meta: {} })
}

export function createRegion(data) {
  return request.Post('/cs/region/create', data, { meta: {} })
}

export function updateRegion(data) {
  return request.Post('/cs/region/update', data, { meta: {} })
}

export function deleteRegion(data) {
  return request.Post('/cs/region/delete', data, { meta: {} })
}

export function getRegionHealth(data) {
  return request.Post('/cs/region/health', data, { meta: {} })
}

export function getRegionLicenses(data) {
  return request.Post('/cs/region/licenses', data, { meta: {} })
}

export function generateLicense(data) {
  return request.Post('/cs/region/license/generate', data, { meta: {} })
}

export function revokeLicense(data) {
  return request.Post('/cs/region/license/revoke', data, { meta: {} })
}
