import { request } from "@/utils/request.js";

/** 获取企业商务配置（平台运营侧） */
export function getCompanyBusinessConfig(params) {
  return request.Get("/company/businessConfig", {
    params,
    meta: {},
  });
}

/** 保存企业默认商务配置 */
export function saveCompanyBusinessConfig(data) {
  return request.Post("/company/businessConfig/default", data, {
    meta: {},
  });
}

/** 添加或更新App商务配置 */
export function saveCompanyBusinessConfigApp(data) {
  return request.Post("/company/businessConfig/app", data, {
    meta: {},
  });
}

/** 删除App商务配置 */
export function deleteCompanyBusinessConfigApp(data) {
  return request.Post("/company/businessConfig/app/delete", data, {
    meta: {},
  });
}

/** 保存赠送套餐扣底价配置 */
export function saveCompanyBusinessConfigGift(data) {
  return request.Post("/company/businessConfig/gift", data, {
    meta: {},
  });
}

/** 从平台商户号（merchant_info.company_id=0）带出支付通道费率 */
export function getPlatformMerchantPaymentFee() {
  return request.Get("/company/businessConfig/platformMerchantFee", {
    meta: {},
  });
}

/** 获取企业商务配置（企业端只读） */
export function getCompanyBusinessConfigEnterprise(params) {
  return request.Get("/company/businessConfig/enterprise", {
    params,
    meta: {},
  });
}

/** 获取私有化部署商务配置 */
export function getDeployBusinessConfig(params) {
  return request.Get("/company/deploy-business-config", {
    params,
    meta: {},
  });
}

/** 保存私有化部署商务配置 */
export function saveDeployBusinessConfig(data) {
  return request.Post("/company/deploy-business-config", data, {
    meta: {},
  });
}

/** 保存场景默认商务配置（国内/海外 + 手续费） */
export function saveBusinessSceneDefault(data) {
  return request.Post("/company/businessConfig/scene/default", data, { meta: {} });
}

/** 保存服务类型商务策略 */
export function saveBusinessServiceRule(data) {
  return request.Post("/company/businessConfig/scene/service", data, { meta: {} });
}

/** 删除服务类型商务策略 */
export function deleteBusinessServiceRule(data) {
  return request.Post("/company/businessConfig/scene/service/delete", data, { meta: {} });
}
