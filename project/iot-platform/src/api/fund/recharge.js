import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/** 在线充值 */
export function rechargeOnlinePay(data) {
  return request.Post("/finance/recharge/onlinePay", data, {
    meta: {  },
  });
}

/** 企业转账充值 */
export function corporateTransfer(data) {
  return request.Post("/finance/recharge/corporateTransfer", data, {
    meta: {  },
  });
}

/** 在线充值支付渠道 */
export function rechargeOnlinePayPayChannel(data) {
  return request.Put("/finance/recharge/onlinePay/payChannel", data, {
    meta: {  },
  });
}

/** 获取对公转账申请列表 */
export function getRechargeApplyList(data) {
  const params = {
    ...data,
    createdEndTime: getEndTimeStamp(data.createdEndTime),
    auditTimeEnd: getEndTimeStamp(data.auditTimeEnd),
  };
  return request.Get("/finance/recharge/apply/list", {
    params,
    meta: {  },
  });
}

/** 获取在线充值订单详情 */
export function getOnlinePayOrderDetail(data) {
  return request.Get("/finance/recharge/onlinePay/orderDetail", {
    params: data,
    meta: {  },
  });
}
