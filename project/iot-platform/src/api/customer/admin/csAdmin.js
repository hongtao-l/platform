import { request } from '@/utils/request.js'

// 平台客服企业下拉（仅已启用客服企业）
export function getCsEnterpriseOptions(data) {
  return request.Post('/cs/admin/enterprise/options', data, { meta: {} })
}

// 平台客服企业管理（新增/编辑/删除）
export function createCsEnterprise(data) {
  return request.Post('/cs/admin/enterprise/create', data, { meta: {} })
}
export function updateCsEnterprise(data) {
  return request.Post('/cs/admin/enterprise/update', data, { meta: {} })
}
export function deleteCsEnterprise(id) {
  return request.Post('/cs/admin/enterprise/delete', { id }, { meta: {} })
}

// 平台客服组
export function getPlatformSeatGroups(data) {
  return request.Post('/cs/seatGroup/platform/list', data, { meta: {} })
}
export function getPlatformSeatGroupDetail(id) {
  return request.Post('/cs/seatGroup/platform/detail', { id }, { meta: {} })
}
export function createPlatformSeatGroup(data) {
  return request.Post('/cs/seatGroup/platform/create', data, { meta: {} })
}
export function updatePlatformSeatGroup(data) {
  return request.Post('/cs/seatGroup/platform/update', data, { meta: {} })
}
export function deletePlatformSeatGroup(id) {
  return request.Post('/cs/seatGroup/platform/delete', { id }, { meta: {} })
}
export function addPlatformSeatGroupMembers(data) {
  return request.Post('/cs/seatGroup/platform/members/add', data, { meta: {} })
}
export function removePlatformSeatGroupMember(id, seatId) {
  return request.Post('/cs/seatGroup/platform/members/remove', { id, seatId }, { meta: {} })
}

// 授权码
export function getAllLicenses() {
  return request.Post('/cs/region/license/all', {}, { meta: {} })
}

// 同步进度
export function getSyncProgress(regionCode) {
  return request.Post('/cs/sync/progress', { regionCode }, { meta: {} })
}

// License 导入模板 / 失败明细
export function getLicenseTemplate() {
  return request.Post('/cs/license/mapping/template', {}, { meta: {} })
}
export function getLicenseFailedCsv(importId) {
  return request.Post('/cs/license/mapping/failedCsv', { importId }, { meta: {} })
}

// SMTP 测试
export function testSMTP(toAddress) {
  return request.Post('/cs/settings/smtp/test', { toAddress }, { meta: {} })
}

// 测试对话
export function testAgentChat(agentId, content) {
  return request.Post('/cs/agent/testChat', { agentId, content }, { meta: {} })
}
export function clearAgentTestChat(agentId) {
  return request.Post('/cs/agent/testChat/clear', { agentId }, { meta: {} })
}
