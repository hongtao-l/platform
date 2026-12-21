import { request } from "@/utils/request.js";

/** 获取企业短信计费列表 */
export function getCompanySmsChargeList(data) {
  return request.Get("/finance/sms/companyCharge/list", {
    params: data,
    meta: {  },
  });
}

/** 添加企业短信计费 */
export function addCompanySmsCharge(data) {
  return request.Post("/finance/sms/companyCharge", data, {
    meta: {  },
  });
}

/** 修改企业短信计费 */
export function updateCompanySmsCharge(data) {
  return request.Put("/finance/sms/companyCharge", data, {
    meta: {  },
  });
}

/** 删除企业短信计费 */
export function deleteCompanySmsCharge(id) {
  return request.Delete(`/finance/sms/companyCharge/${id}`, {
    meta: {  },
  });
}

/** 获取企业短信计费详情 */
export function getCompanySmsChargeDetail(id) {
  return request.Get(`/finance/sms/companyCharge/${id}`, {
    meta: {  },
  });
}

/** 获取默认短信计费列表 */
export function getDefaultSmsChargeList(data) {
  return request.Get("/finance/sms/defaultCharge/list", {
    params: data,
    meta: {  },
  });
}

/** 获取默认短信计费国家列表 */
export function getDefaultSmsChargeCountryList(data) {
  return request.Get("/finance/sms/defaultCharge/country/list", {
    params: data,
    meta: {  },
  });
}

/** 修改默认短信计费国家 */
export function updateDefaultSmsChargeCountry(data) {
  return request.Put("/finance/sms/defaultCharge/country", data, {
    meta: {  },
  });
}

/** 获取短信服务账户列表 */
export function getSmsServerAccountList(data) {
  return request.Get("/finance/sms/serverAccount/list", {
    params: data,
    meta: {  },
  });
}

/** 获取短信账单列表 */
export function getSmsBillList(data) {
  return request.Get("/finance/sms/bill/list", {
    params: data,
    meta: {  },
  });
}

/** 获取短信账单详情 */
export function getSmsBillDetail(id) {
  return request.Get(`/finance/sms/bill/${id}`, {
    meta: {  },
  });
}
