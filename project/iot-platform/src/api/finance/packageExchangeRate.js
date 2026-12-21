import { request } from "@/utils/request.js";

/** 获取套餐当前汇率 */
export function getPackageExchangeRate() {
  return request.Get("/finance/packageExchangeRate", {
    meta: {  },
  });
}
/** 修改套餐汇率 */
export function updatePackageExchangeRate(data) {
  return request.Put("/finance/packageExchangeRate", data, {
    meta: {  },
  });
}

/** 获取套餐汇率变更记录 */
export function getPackageExchangeRateLogList(data) {
  return request.Get("/finance/packageExchangeRate/changeRecord/list", {
    params: data,
    meta: {  },
  });
}

/** 获取提现结算汇率 */
export function getWithdrawExchangeRate() {
  return request.Get("/finance/withdrawExchangeRate", {
    meta: {  },
  });
}

/** 修改提现结算汇率 */
export function updateWithdrawExchangeRate(data) {
  return request.Put("/finance/withdrawExchangeRate", data, {
    meta: {  },
  });
}

/** 获取提现汇率变更记录 */
export function getWithdrawExchangeRateLogList(data) {
  return request.Get("/finance/withdrawExchangeRate/changeRecord/list", {
    params: data,
    meta: {  },
  });
}
