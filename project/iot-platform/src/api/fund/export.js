import { request } from "@/utils/request.js";

/** 导出短信账单 */
export function exportSmsBill(data) {
  return request.Get("/finance/sms/bill/list/export", {
    params: data,
    meta: {  requestType: "blob" },
  });
}
