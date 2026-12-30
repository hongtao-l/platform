import { request } from '@/utils/request.js'

// 客服中心 · 帮助中心 / FAQ 管理
export function getHelpCenterApps() {
  return request.Post('/cs/helpCenter/apps/list', {}, { meta: {} })
}

export function getHelpCenterContent(data) {
  return request.Post('/cs/helpCenter/content', data, { meta: {} })
}

export function createHelpFaq(data) {
  return request.Post('/cs/helpCenter/faq/create', data, { meta: {} })
}

export function updateHelpFaq(data) {
  return request.Post('/cs/helpCenter/faq/update', data, { meta: {} })
}

export function deleteHelpFaq(data) {
  return request.Post('/cs/helpCenter/faq/delete', data, { meta: {} })
}

export function setHelpFaqStatus(data) {
  return request.Post('/cs/helpCenter/faq/status', data, { meta: {} })
}

export function batchSetHelpFaqStatus(data) {
  return request.Post('/cs/helpCenter/faq/batch-status', data, { meta: {} })
}

export function createHelpCategory(data) {
  return request.Post('/cs/helpCenter/category/create', data, { meta: {} })
}

export function updateHelpCategory(data) {
  return request.Post('/cs/helpCenter/category/update', data, { meta: {} })
}

export function deleteHelpCategory(data) {
  return request.Post('/cs/helpCenter/category/delete', data, { meta: {} })
}

export function setHelpCategoryStatus(data) {
  return request.Post('/cs/helpCenter/category/status', data, { meta: {} })
}

export function saveHelpCommonQuestions(data) {
  return request.Post('/cs/helpCenter/common/save', data, { meta: {} })
}

export function enableHelpAppCustom(data) {
  return request.Post('/cs/helpCenter/app/enable-custom', data, { meta: {} })
}

export function restoreHelpAppFollow(data) {
  return request.Post('/cs/helpCenter/app/restore-follow', data, { meta: {} })
}
