import { request } from '@/utils/request.js'

const BASE = '/iot'

// ============ 类目 API ============

export function listCategory(params) {
  return request.Post(`${BASE}/category/list`, params)
}

export function addCategory(data) {
  return request.Post(`${BASE}/category/add`, data)
}

export function updateCategory(data) {
  return request.Post(`${BASE}/category/update`, data)
}

export function deleteCategory(id) {
  return request.Delete(`${BASE}/category/delete`, {}, { params: { id } })
}

export function getCategoryList() {
  return request.Get(`${BASE}/category/getList`)
}

/** 获取类目树（含 isLeaf，叶子才可作为产品类目） */
export function getCategoryTree() {
  return request.Get(`${BASE}/category/tree`)
}

// ============ 模块 API ============

export function listModule(params) {
  return request.Get(`${BASE}/module/list`, { params })
}

export function listAllModule(params) {
  return request.Get(`${BASE}/module/all`, { params })
}

export function addModule(data) {
  return request.Post(`${BASE}/module/add`, data)
}

export function updateModule(data) {
  return request.Post(`${BASE}/module/update`, data)
}

export function deleteModule(id) {
  return request.Delete(`${BASE}/module/delete`, {}, { params: { id } })
}

// ============ 能力 API ============

export function listCapability(params) {
  return request.Post(`${BASE}/capability/list`, params)
}

export function addCapability(data) {
  return request.Post(`${BASE}/capability/add`, data)
}

export function updateCapability(data) {
  return request.Post(`${BASE}/capability/update`, data)
}

export function deleteCapability(id) {
  return request.Delete(`${BASE}/capability/delete`, {}, { params: { id } })
}

// ============ 类目能力关联 API ============

export function getCategoryCapabilities(params) {
  return request.Get(`${BASE}/category/capabilities`, { params })
}

export function getAvailableCapabilities(params) {
  return request.Get(`${BASE}/category/available-capabilities`, { params })
}

export function importCapabilities(data) {
  return request.Post(`${BASE}/category/capabilities/import`, data)
}

export function removeCategoryCapability(params) {
  return request.Delete(`${BASE}/category/capabilities`, {}, { params })
}

export function updateCategoryCapability(data) {
  return request.Post(`${BASE}/category/capabilities`, data)
}
