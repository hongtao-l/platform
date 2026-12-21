import { request } from "@/utils/request.js";

/** 获取收件地址列表 */
export function deliveryAddressList(data) {
  return request.Get("/finance/deliveryAddress/list", {
    params: data,
    meta: {  },
  });
}

/** 添加收件地址 */
export function addDeliveryAddress(data) {
  return request.Post("/finance/deliveryAddress", data, {
    meta: {  },
  });
}

/** 更新收件地址 */
export function updateDeliveryAddress(data) {
  return request.Put("/finance/deliveryAddress", data, {
    meta: {  },
  });
}

/** 删除收件地址 */
export function deleteDeliveryAddress(id) {
  return request.Delete(`/finance/deliveryAddress/${id}`, {
    meta: {  },
  });
}

/** 设置默认收件地址 */
export function setDefaultDeliveryAddress(data) {
  return request.Put("/finance/deliveryAddress/default", data, {
    meta: {  },
  });
}

/** 获取默认收件地址 */
export function getDefaultDeliveryAddress(data) {
  return request.Get("/finance/deliveryAddress/default", {
    params: data,
    meta: {  },
  });
}

/** 获取平台默认收件地址 */
export function getPlatformDeliveryAddressDefault(data) {
  return request.Get("/finance/deliveryAddress/platformDefault", {
    meta: {  },
  });
}

/** 获取邮箱列表 */
export function emailList(data) {
  return request.Get("/finance/email/list", {
    params: data,
    meta: {  },
  });
}

/** 新增邮箱 */
export function addEmail(data) {
  return request.Post("/finance/email", data, {
    meta: {  },
  });
}

/** 修改邮箱 */
export function updateEmail(data) {
  return request.Put("/finance/email", data, {
    meta: {  },
  });
}

/** 删除邮箱 */
export function deleteEmail(id) {
  return request.Delete(`/finance/email/${id}`, {
    meta: {  },
  });
}

/** 设置默认邮箱 */
export function setDefaultEmail(data) {
  return request.Put("/finance/email/default", data, {
    meta: {  },
  });
}

/** 获取默认邮箱 */
export function getDefaultEmail(data) {
  return request.Get("/finance/email/default", {
    params: data,
    meta: {  },
  });
}

/** 获取默认发票抬头 */
export function getDefaultFapiaoHeader(data) {
  return request.Get("/finance/fapiaoHeader/default", {
    params: data,
    meta: {  },
  });
}

/** 设置默认发票抬头 */
export function setDefaultFapiaoHeader(data) {
  return request.Put("/finance/fapiaoHeader/default", data, {
    meta: {  },
  });
}

/** 新增发票抬头 */
export function addFapiaoHeader(data) {
  return request.Post("/finance/fapiaoHeader", data, {
    meta: {  },
  });
}

/** 更新发票抬头 */
export function updateFapiaoHeader(data) {
  return request.Put("/finance/fapiaoHeader", data, {
    meta: {  },
  });
}

/** 获取发票抬头列表 */
export function getFapiaoHeaderList(data) {
  return request.Get("/finance/fapiaoHeader/list", {
    params: data,
    meta: {  },
  });
}

/** 删除发票抬头 */
export function deleteFapiaoHeader(id) {
  return request.Delete(`/finance/fapiaoHeader/${id}`, {
    meta: {  },
  });
}

/** 获取平台默认发票抬头 */
export function getplatformFapiaoDefault() {
  return request.Get("/finance/fapiaoHeader/platformDefault", {
    meta: {  },
  });
}

/** 申请开票 */
export function applyInvoice(data) {
  return request.Post("/finance/fapiaoRecord", data, {
    meta: {  },
  });
}

/** 获取发票记录列表 */
export function getFapiaoRecordList(data) {
  // 结束时间由调用方（search.vue 的 getEndTimeStamp）统一处理，此处不得再叠加一次
  return request.Get("/finance/fapiaoRecord/list", {
    params: data,
    meta: {  },
  });
}

/** 获取发票记录详情 */
export function getFapiaoRecordDetail(id) {
  return request.Get(`/finance/fapiaoRecord/${id}`, {
    meta: {  },
  });
}

/** 获取未开票充值订单列表 */
export function getUnFapiaoRechargeOrderList(data) {
  return request.Get("/finance/fapiaoRecord/unFapiaoRechargeOrderList", {
    params: data,
    meta: {  },
  });
}

/** 获取相关订单列表 */
export function getRelatedOrders(params) {
  return request.Get(`/finance/fapiaoRecord/relatedOrders/${params.id}`, {
    params,
    meta: {  },
  });
}

/** 获取发票记录统计 */
export function getFapiaoRecordStatistics(data) {
  return request.Get("/finance/fapiaoRecord/statistics", {
    params: data,
    meta: {  },
  });
}

/** 获取发票收据列表 */
export function getFapiaoReceiptList(data) {
  // 结束时间由调用方（search.vue 的 getEndTimeStamp）统一处理，此处不得再叠加一次
  return request.Get("/finance/fapiaoRecord/receipt/list", {
    params: data,
    meta: {  },
  });
}
