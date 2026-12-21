import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 提现申请 */
export function withdrawApply(data) {
  return request.Post("/finance/withdraw/apply", data, {
    meta: {  },
  });
}

/** 提现申请列表 */
export function withdrawApplyList(data) {
  const params = {
    ...data,
    createdEndTime: getEndTimeStamp(data.createdEndTime),
    payEndTime: getEndTimeStamp(data.payEndTime),
    auditEndTime: getEndTimeStamp(data.auditEndTime),
  };
  return request.Get("/finance/withdraw/apply/list", {
    params,
    meta: {  },
  });
}
