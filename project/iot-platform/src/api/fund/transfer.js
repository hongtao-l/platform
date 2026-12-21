import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 转账申请 */
export function transferApply(data) {
  return request.Post("/finance/transfer/apply", data, {
    meta: {  },
  });
}

/** 转账申请列表 */
export function transferApplyList(data) {
  return request.Get("/finance/transfer/apply/list", {
    params: {
      ...data,
      createdEndTime: getEndTimeStamp(data.createdEndTime),
      auditTimeEnd: getEndTimeStamp(data.auditTimeEnd),
    },
    meta: {  },
  });
}
