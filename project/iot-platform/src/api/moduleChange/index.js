import { request } from "@/utils/request.js";

/** 创建改号工单 */
export function createModuleChangeOrder(data) {
  return request.Post("/product/moduleChange/order", data, { meta: {} });
}

/** 改号工单列表 */
export function listModuleChangeOrders(params) {
  return request.Get("/product/moduleChange/order/list", { params, meta: {} });
}

/** 改号工单详情 */
export function getModuleChangeOrder(id) {
  return request.Get(`/product/moduleChange/order/${id}`, { meta: {} });
}

/** 改号工单 License 明细（分页） */
export function getModuleChangeOrderLicenses(id, params) {
  return request.Get(`/product/moduleChange/order/${id}/licenses`, { params, meta: {} });
}

/** 关闭改号工单 */
export function closeModuleChangeOrder(id) {
  return request.Post("/product/moduleChange/order/close", { id }, { meta: {} });
}

/** 批量修改产测分组 */
export function updateModuleChangeOrderGroup(data) {
  return request.Post("/product/moduleChange/order/testGroup", data, { meta: {} });
}

/** 预检改号 License 文件 */
export function checkModuleChangeLicenses(data) {
  return request.Post("/product/moduleChange/operation/check", data, { meta: {} });
}

/** 发起改号 */
export function createModuleChangeOperation(data) {
  return request.Post("/product/moduleChange/operation", data, { meta: {} });
}

/** 后台改号操作列表 */
export function listModuleChangeOperations(params) {
  return request.Get("/product/moduleChange/operation/list", { params, meta: {} });
}

/** 后台改号操作明细 */
export function getModuleChangeOperation(id) {
  return request.Get(`/product/moduleChange/operation/${id}`, { meta: {} });
}

/** 导出后台改号操作明细 */
export function exportModuleChangeOperation(id) {
  return request.Get("/product/moduleChange/operation/export", { params: { id }, meta: {}, timeout: 40000 });
}

/** 变更记录列表 */
export function listModuleChangeRecords(params) {
  return request.Get("/device/moduleChange/record/list", { params, meta: {} });
}

/** 导出变更记录 */
export function exportModuleChangeRecords(params) {
  return request.Get("/device/moduleChange/record/export", { params, meta: {}, timeout: 40000 });
}

/** License 变更历史 */
export function getModuleChangeLicenseHistory(license) {
  return request.Get("/device/moduleChange/record/licenseHistory", { params: { license }, meta: {} });
}
