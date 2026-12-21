import { request } from '@/utils/request.js'

// 平台客服企业管理-企业列表
export function getAdminEnterpriseList(data) {
  return request.Post('/cs/admin/enterprise/list', data, { meta: {} })
}

// 平台代管企业员工列表
export function getAdminCompanyStaffList(data) {
  return request.Post('/cs/admin/staff/list', data, { meta: {} })
}
// 平台代管企业员工 CRUD
export function createAdminCompanyStaff(data) {
  return request.Post('/cs/admin/staff/create', data, { meta: {} })
}
export function updateAdminCompanyStaff(data) {
  return request.Post('/cs/admin/staff/update', data, { meta: {} })
}
export function deleteAdminCompanyStaff(data) {
  return request.Post('/cs/admin/staff/delete', data, { meta: {} })
}
export function resetAdminCompanyStaffPassword(data) {
  return request.Post('/cs/admin/staff/resetPassword', data, { meta: {} })
}

// 客服产品线列表
export function getCsProductLineList(data) {
  return request.Post('/cs/productLine/list', data, { meta: {} })
}
// 客服产品线 CRUD
export function createCsProductLine(data) {
  return request.Post('/cs/productLine/create', data, { meta: {} })
}
export function updateCsProductLine(data) {
  return request.Post('/cs/productLine/update', data, { meta: {} })
}
export function deleteCsProductLine(data) {
  return request.Post('/cs/productLine/delete', data, { meta: {} })
}
