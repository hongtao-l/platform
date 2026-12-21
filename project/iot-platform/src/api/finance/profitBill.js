import { request } from "@/utils/request.js";

/** 获取抽佣出账日 */
export function getCommissionBillDay() {
  return request.Get("/finance/account/profitBillCycle/default", {
    meta: {  },
  });
}

/** 修改抽佣出账日 */
export function updateCommissionBillDay(data) {
  return request.Put("/finance/account/profitBillCycle/default", data, {
    meta: {  },
  });
}

/** 获取已出账账单列表 */
export function getCommissionBillList(params) {
  return request.Get("/finance/profitBill/list", {
    params,
    meta: {  },
  });
}

/** 获取账单详情 */
export function getCommissionBillDetail(billId) {
  return request.Get(`/finance/profitBill/${billId}`, {
    meta: {  },
  });
}

/** 获取账单订单明细列表 */
export function getCommissionBillOrders(params) {
  return request.Get("/finance/profitBill/order/list", {
    params,
    meta: {  },
  });
}

/** 确认出账 */
export function confirmCommissionBill(data) {
  return request.Put("/finance/profitBill/confirm", data, {
    meta: {  },
  });
}
/** 导出账单订单明细 */
export function exportCommissionBillOrders(params) {
  return request.Get("/finance/profitBill/order/list/export", {
    params,
    meta: { requestType: "blob" },
  });
}

/** 获取账单操作记录 */
export function getCommissionBillLogs(billId) {
  return request.Get(`/finance/profitBill/statusRecord/list`, {
    params: { billId },
    meta: {  },
  });
}

/** 获取订单抽佣列表（企业自收款：已出账 + 未出账） */
export function getCommissionOrderList(params) {
  return request.Get('/finance/commission/order/list', {
    params,
    meta: {},
  });
}

/** 导出订单抽佣列表 */
export function exportCommissionOrderList(params) {
  return request.Get('/finance/commission/order/list/export', {
    params,
    meta: { requestType: 'blob' },
  });
}

/** 获取订单抽佣全量汇总（顶部三张状态卡，不随筛选变化） */
export function getCommissionOrderSummary(params) {
  return request.Get('/finance/commission/order/summary', {
    params,
    meta: {},
  });
}
