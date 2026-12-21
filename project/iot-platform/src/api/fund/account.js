import { request } from "@/utils/request.js";

/** 资金统计 */
export function fundsStatistics(data) {
  return request.Get("/finance/funds/statistics", {
    params: data,
    meta: {  },
  });
}

/** 获取收益账户列表 */
export function accountProfitList(data) {
  return request.Get("/finance/account/profit/list", {
    params: data,
    meta: {  },
  });
}

/** 提现企业账户信息 */
export function accountWithdraw(data) {
  return request.Get("/finance/account/withdraw", {
    params: data,
    meta: {  },
  });
}


/** 设置企业提现账户 */
export function updateAccountWithdraw(data) {
  return request.Put("/finance/account/withdraw", data, {
    meta: {  },
  });
}

/** 获取消费账户信息 */
export function accountBalanceDetail(data) {
  return request.Get("/finance/account/balance/detail", {
    params: data,
    meta: {  },
  });
}

/** 获取平台在线充值账户选项（企业端） */
export function onlinePayAccountOptions(data) {
  return request.Get("/finance/account/onlinePay/options", {
    params: data,
    meta: {  },
  });
}

/** 设置账户余额告警 */
export function setBalanceAlarmSetting(data) {
  return request.Put("/finance/account/balance/alarm", data, {
    meta: {  },
  });
}

/** 获取收益账户12月统计数据 */
export function accountLastYearOverview(data) {
  return request.Get("/finance/account/lastYear/overview", {
    params: data,
    meta: {  },
  });
}

/** 获取收益账单周期 */
export function getProfitBillCycle(data) {
  return request.Get("/finance/account/profitBillCycle", {
    params: data,
    meta: {  },
  });
}
