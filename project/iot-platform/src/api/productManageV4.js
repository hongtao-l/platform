import { request } from '@/utils/request.js'

const BASE = '/thingModelV4/product'

// 复制 V4 产品
export function v4CopyProduct(data) {
  return request.Post(`${BASE}/copy`, data)
}

// 删除 V4 产品
export function v4DeleteProduct(params) {
  return request.Delete(`${BASE}/delete`, {}, { params })
}

// 开发产品（新版）入口列表
export function v4DevelopableProductList(data) {
  return request.Post(`${BASE}/developable-list`, data)
}

// 产品审核（新版）入口列表
export function v4AuditProductList(data) {
  return request.Post(`${BASE}/audit-list`, data)
}

// 读取产品物模型配置
export function v4GetProductCapabilityConfig(params) {
  return request.Get(`${BASE}/capability-config`, { params })
}

// 产品可选能力项（顶级类目及子类目已关联能力）
export function v4ProductAvailableCapabilities(params) {
  return request.Get(`${BASE}/available-capabilities`, { params })
}

// 保存产品物模型配置
export function v4SaveProductCapabilityConfig(data) {
  return request.Post(`${BASE}/capability-config/save`, data)
}

// 生成产品 TSL
export function v4GetProductTsl(params) {
  return request.Get(`${BASE}/tsl`, { params })
}

// 产品详情 + 物模型统计
export function v4GetProductDetail(params) {
  return request.Get(`${BASE}/detail`, { params })
}

// APP 控制面板配置（步骤 3）
export function v4GetProductAppConfig(params) {
  return request.Get(`${BASE}/app-config`, { params })
}

export function v4SaveProductAppConfig(data) {
  return request.Post(`${BASE}/app-config/save`, data)
}

// 产品配置：配网信息 + 安装指引（步骤 2）
export function v4GetProductConfig(params) {
  return request.Get(`${BASE}/product-config`, { params })
}

export function v4SaveProductConfig(data) {
  return request.Post(`${BASE}/product-config/save`, data)
}

// 平台服务（步骤 4）
export function v4GetProductServices(params) {
  return request.Get(`${BASE}/services`, { params })
}

export function v4SaveProductServices(data) {
  return request.Post(`${BASE}/services/save`, data)
}
