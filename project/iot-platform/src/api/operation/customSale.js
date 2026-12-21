import { request } from '@/utils/request.js'

/** 功能入口列表（平台视角可传 companyId 切换企业） */
export function getCustomSaleEntryList(params = {}) {
  return request.Get('/custom-sale/entry/list', {
    params,
    meta: {},
  })
}

/** 新增功能入口 */
export function addCustomSaleEntry(data) {
  return request.Post('/custom-sale/entry', data, {
    meta: {},
  })
}

/** 编辑功能入口 */
export function updateCustomSaleEntry(data) {
  return request.Put('/custom-sale/entry', data, {
    meta: {},
  })
}

/** 删除功能入口 */
export function deleteCustomSaleEntry(id) {
  return request.Delete(`/custom-sale/entry/${id}`, {}, {
    meta: {},
  })
}

/** 功能入口详情 */
export function getCustomSaleEntryDetail(id) {
  return request.Get(`/custom-sale/entry/${id}`, {
    meta: {},
  })
}

/** 分类树（含「所有分类」套餐总数与「未分类」数量） */
export function getCustomSaleCategoryTree(params = {}) {
  return request.Get('/custom-sale/category/tree', {
    params,
    meta: {},
  })
}

/** 新增分类 */
export function addCustomSaleCategory(data) {
  return request.Post('/custom-sale/category', data, {
    meta: {},
  })
}

/** 编辑分类 */
export function updateCustomSaleCategory(data) {
  return request.Put('/custom-sale/category', data, {
    meta: {},
  })
}

/** 删除分类 */
export function deleteCustomSaleCategory(id) {
  return request.Delete(`/custom-sale/category/${id}`, {}, {
    meta: {},
  })
}

/** 分类排序 */
export function sortCustomSaleCategory(data) {
  return request.Post('/custom-sale/category/sort', data, {
    meta: {},
  })
}

/** 套餐清单列表（categoryId：-1/不传=所有；0=未分类；>0=指定分类含子级） */
export function getCustomSalePackageList(params = {}) {
  return request.Get('/custom-sale/package/list', {
    params,
    meta: {},
  })
}

/** 可选套餐列表（来源本企业套餐配置，已排除本入口已添加） */
export function getCustomSaleSelectList(params = {}) {
  return request.Get('/custom-sale/package/selectList', {
    params,
    meta: {},
  })
}

/** 批量添加套餐 */
export function addCustomSalePackage(data) {
  return request.Post('/custom-sale/package', data, {
    meta: {},
  })
}

/** 编辑套餐售卖参数 */
export function updateCustomSalePackage(data) {
  return request.Put('/custom-sale/package', data, {
    meta: {},
  })
}

/** 移除套餐 */
export function deleteCustomSalePackage(id) {
  return request.Delete(`/custom-sale/package/${id}`, {}, {
    meta: {},
  })
}
