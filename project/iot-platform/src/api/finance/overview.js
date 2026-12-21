import { request } from "@/utils/request.js";

/** 获取账户概览 */
export function getAccountOverview(data) {
  return request.Get("/finance/account/overview", {
    params: data,
    meta: {  },
  });
}
