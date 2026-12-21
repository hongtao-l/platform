import { request } from "@/utils/request.js";

/** 获取企业流量计费列表 */
export function getCompanyChargeList(data) {
  return request.Get("/finance/deviceTraffic/companyCharge/list", {
    params: data,
    meta: {  },
  });
}

/** 获取企业流量计费详情 */
export function getCompanyChargeDetail(id) {
  return request.Get(`/finance/deviceTraffic/companyCharge/${id}`, {
    meta: {  },
  });
}

/** 添加企业流量计费 */
export function addCompanyCharge(data) {
  return request.Post("/finance/deviceTraffic/companyCharge", data, {
    meta: {  },
  });
}

/** 修改企业流量计费 */
export function updateCompanyCharge(data) {
  return request.Put("/finance/deviceTraffic/companyCharge", data, {
    meta: {  },
  });
}

/** 删除企业流量计费 */
export function deleteCompanyCharge(id) {
  return request.Delete(`/finance/deviceTraffic/companyCharge/${id}`, {
    meta: {  },
  });
}

/** 获取默认流量计费列表 */
export function getDefaultChargeList(data) {
  return request.Get("/finance/deviceTraffic/defaultCharge/list", {
    params: data,
    meta: {  },
  });
}

/** 获取默认流量计费国家列表 */
export function getDefaultChargeCountryList(data) {
  return request.Get("/finance/deviceTraffic/defaultCharge/region/list", {
    params: data,
    meta: {  },
  });
}

/** 修改默认流量计费国家 */
export function updateDefaultChargeCountry(data) {
  return request.Put("/finance/deviceTraffic/defaultCharge/region", data, {
    meta: {  },
  });
}

/** 获取设备流量服务账户列表 */
export function getDeviceTrafficServerAccountList(data) {
  return request.Get("/finance/deviceTraffic/serverAccount/list", {
    params: data,
    meta: {  },
  });
}

/** 获取设备流量账单列表 */
export function getDeviceTrafficBillList(data) {
  return request.Get("/finance/deviceTraffic/bill/list", {
    params: data,
    meta: {  },
  });
}

/** 获取设备流量账单详情 */
export function getDeviceTrafficBillDetail(id) {
  return request.Get(`/finance/deviceTraffic/bill/${id}`, {
    meta: {  },
  });
}
