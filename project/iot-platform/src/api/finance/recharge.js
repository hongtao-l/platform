import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 充值审核 */
export function rechargeAudit(data) {
  return request.Put("/finance/recharge/apply/audit", data, {
    meta: {  },
  });
}

/** 获取充值申请列表 */
export function getRechargeApplyList(data) {
  const params = {
    ...data,
    createdEndTime: getEndTimeStamp(data.createdEndTime),
  };
  return request.Get("/finance/recharge/apply/list", {
    params,
    meta: {  },
  });
}
