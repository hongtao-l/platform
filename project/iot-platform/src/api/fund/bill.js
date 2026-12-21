import { request } from "@/utils/request.js";

/** 获取可划转账单列表 */
export function getCanTransferList(data) {
  return request.Get("/finance/bill/canTransfer/list", {
    params: data,
    meta: {  },
  });
}

/** 获取可提现订单列表 */
export function getCanWithdrawList(data) {
  return request.Get("/finance/bill/canWithdraw/list", {
    params: data,
    meta: {  },
  });
}
