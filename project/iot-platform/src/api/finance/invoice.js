import { request } from "@/utils/request.js";

/** 获取发票记录列表 */
export function getFapiaoRecordList(data) {
  // 结束时间由调用方（search.vue 的 getEndTimeStamp）统一处理，此处不得再叠加一次
  return request.Get("/finance/fapiaoRecord/list", {
    params: data,
    meta: {  },
  });
}

/** 发票记录审核 */
export function fapiaoRecordAudit(data) {
  return request.Put("/finance/fapiaoRecord/audit", data, {
    meta: {  },
  });
}
