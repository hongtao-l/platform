import { request } from '@/utils/request.js'

export function listInfraConfigs(data) {
  return request.Post('/cs/region/infra/list', data, { meta: {} })
}

export function createInfraConfig(data) {
  return request.Post('/cs/region/infra/create', data, { meta: {} })
}

export function updateInfraConfig(data) {
  return request.Post('/cs/region/infra/update', data, { meta: {} })
}

export function deleteInfraConfig(data) {
  return request.Post('/cs/region/infra/delete', data, { meta: {} })
}

export function setDefaultInfra(data) {
  return request.Post('/cs/region/infra/setDefault', data, { meta: {} })
}

export function verifyInfraConfig(data) {
  return request.Post('/cs/region/infra/verify', data, { meta: {} })
}

export function getInfraStatus(data) {
  return request.Post('/cs/region/infra/status', data, { meta: {} })
}
