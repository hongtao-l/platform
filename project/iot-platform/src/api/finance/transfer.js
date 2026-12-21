import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 提现审核 */
export function withdrawAudit(data) {
  return request.Put("/finance/withdraw/apply/audit", data, {
    meta: {  },
  });
}

/** 转账审核 */
export function transferAudit(data) {
  return request.Put("/finance/transfer/apply/audit", data, {
    meta: {  },
  });
}

/** 获取转账审核列表 */
export function transferList(data) {
  return request.Get("/finance/transfer/apply/list", {
    params: {
      ...data,
      createdEndTime: getEndTimeStamp(data.createdEndTime),
      auditTimeEnd: getEndTimeStamp(data.auditTimeEnd),
    },
    meta: {  },
  });
}
