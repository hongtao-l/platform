import { request } from "@/utils/request.js";

/** 添加平台在线充值账户 */
export function onlinePayAdd(data) {
  return request.Post("/finance/account/onlinePay", data, {
    meta: {  },
  });
}
/** 获取平台在线充值账户列表 */
export function onlinePayList(data) {
  return request.Get("/finance/account/onlinePay/list", {
    params: data,
    meta: {  },
  });
}

/** 删除平台在线充值账户 */
export function onlinePayDelete(data) {
  return request.Delete(`/finance/account/onlinePay/${data.id}`, {
    meta: {  },
  });
}

/** 修改平台在线充值账户 */
export function onlinePayUpdate(data) {
  return request.Put("/finance/account/onlinePay", data, {
    meta: {  },
  });
}

/** 设置默认在线充值账户 */
export function onlinePaySetDefault(id) {
  return request.Put("/finance/account/onlinePay/default", { id }, {
    meta: {  },
  });
}
/** 获取单个平台在线充值账户信息 */
export function onlinePayDetail(data) {
  return request.Get(`/finance/account/onlinePay/${data.id}`, {
    meta: {  },
  });
}

/** 获取企业对公账户信息 */
export function corporateTransfer(data) {
  return request.Get("/finance/account/corporateTransfer", {
    params: data,
    meta: {  },
  });
}

/** 修改企业对公账户 */
export function corporateTransferUpdate(data) {
  return request.Put("/finance/account/corporateTransfer", data, {
    meta: {  },
  });
}
