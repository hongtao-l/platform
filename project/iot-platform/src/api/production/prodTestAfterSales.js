import { request } from "@/utils/request.js";

/**
 * @description 获取产测售后操作记录列表（列表视图）
 */
export function getProdTestResetRecordList(params) {
  return request.Get("/produce/prodTestAfterSales/list", {
    params,
    meta: {}
  });
}

/**
 * @description 获取产测售后按天汇总
 */
export function getProdTestResetDailySummary(params) {
  return request.Get("/produce/prodTestAfterSales/dailySummary", {
    params,
    meta: {}
  });
}

/**
 * @description 获取产测售后某日明细（抽屉）
 */
export function getProdTestResetDailyDetail(params) {
  return request.Get("/produce/prodTestAfterSales/dailyDetail", {
    params,
    meta: {}
  });
}

/**
 * @description 导出产测售后操作记录列表
 */
export function exportProdTestResetRecordList(params) {
  return request.Get("/produce/prodTestAfterSales/list/export", {
    params,
    meta: {}
  });
}

/**
 * @description 导出产测售后按天汇总
 */
export function exportProdTestResetDailySummary(params) {
  return request.Get("/produce/prodTestAfterSales/dailySummary/export", {
    params,
    meta: {}
  });
}

/**
 * @description 导出产测售后某日明细（抽屉内导出）
 */
export function exportProdTestResetDailyDetail(params) {
  return request.Get("/produce/prodTestAfterSales/dailyDetail/export", {
    params,
    meta: {}
  });
}
