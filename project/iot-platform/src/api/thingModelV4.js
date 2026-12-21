import { request } from '@/utils/request.js'

const BASE = '/thingModelV4'

// ==================== 能力模块 ====================
export function v4ListModule(params) {
  return request.Get(`${BASE}/module/list`, { params })
}

export function v4AddModule(data) {
  return request.Post(`${BASE}/module/add`, data)
}

export function v4UpdateModule(data) {
  return request.Post(`${BASE}/module/update`, data)
}

export function v4DeleteModule(id) {
  return request.Delete(`${BASE}/module/delete`, {}, { params: { id } })
}

// ==================== 能力项 ====================
export function v4ListCapability(data) {
  return request.Post(`${BASE}/capability/list`, data)
}

export function v4AddCapability(data) {
  return request.Post(`${BASE}/capability/add`, data)
}

export function v4UpdateCapability(data) {
  return request.Post(`${BASE}/capability/update`, data)
}

export function v4DeleteCapability(id) {
  return request.Delete(`${BASE}/capability/delete`, {}, { params: { id } })
}

// ==================== 类目 ====================
export function v4CategoryTree() {
  return request.Get(`${BASE}/category/tree`)
}

export function v4AddCategory(data) {
  return request.Post(`${BASE}/category/add`, data)
}

export function v4UpdateCategory(data) {
  return request.Post(`${BASE}/category/update`, data)
}

export function v4DeleteCategory(id) {
  return request.Delete(`${BASE}/category/delete`, {}, { params: { id } })
}

// ==================== 类目能力 ====================
export function v4CategoryCapabilities(params) {
  return request.Get(`${BASE}/category/capabilities`, { params })
}

export function v4AvailableCapabilities(params) {
  return request.Get(`${BASE}/category/available-capabilities`, { params })
}

export function v4ImportCapabilities(data) {
  return request.Post(`${BASE}/category/capabilities/import`, data)
}

export function v4RemoveCategoryCapability(params) {
  return request.Delete(`${BASE}/category/capabilities`, {}, { params })
}

export function v4SaveCategoryCapabilityParam(data) {
  return request.Post(`${BASE}/category/capabilities/param`, data)
}

export function v4RemoveCategoryCapabilityParam(params) {
  return request.Delete(`${BASE}/category/capabilities/param`, {}, { params })
}

// ==================== 类目配置详情 ====================
export function v4CategoryDetail(params) {
  return request.Get(`${BASE}/category/detail`, { params })
}

export function v4CategoryAppConfig(params) {
  return request.Get(`${BASE}/category/app-config`, { params })
}

export function v4SaveCategoryAppConfig(data) {
  return request.Post(`${BASE}/category/app-config/save`, data)
}

export function v4CategoryProductConfig(params) {
  return request.Get(`${BASE}/category/product-config`, { params })
}

export function v4SaveCategoryProductConfig(data) {
  return request.Post(`${BASE}/category/product-config/save`, data)
}

export function v4CategoryServices(params) {
  return request.Get(`${BASE}/category/services`, { params })
}

export function v4AvailableCategoryServices(params) {
  return request.Get(`${BASE}/category/services/available`, { params })
}

export function v4ImportCategoryServices(data) {
  return request.Post(`${BASE}/category/services/import`, data)
}

export function v4ToggleCategoryService(data) {
  return request.Post(`${BASE}/category/services/toggle`, data)
}

export function v4RemoveCategoryService(params) {
  return request.Delete(`${BASE}/category/services`, {}, { params })
}
