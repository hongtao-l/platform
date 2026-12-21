import { request } from "@/utils/request.js";



/** 获取默认收益账单周期 */
export function getDefaultProfitBillCycle(data) {
  return request.Get("/finance/account/profitBillCycle/default", {
    params: data,
    meta: {  },
  });
}

/** 设置默认收益账单周期 */
export function setDefaultProfitBillCycle(data) {
  return request.Put("/finance/account/profitBillCycle/default", data, {
    meta: {  },
  });
}
