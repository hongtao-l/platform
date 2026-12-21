import { useAppStore } from '@/stores/app.js'
import { request } from '@/utils/request.js'

/** 获取自动分润配置列表 */
export function getAutoShareList(params) {
  return request.Get('/profitShare/autoConfig/list', { params })
}

/** 获取自动分润配置详情 */
export function getAutoShareDetail(id) {
  return request.Get(`/profitShare/autoConfig/detail/${id}`)
}

/** 创建自动分润配置 */
export function createAutoShare(data) {
  return request.Post('/profitShare/autoConfig', data)
}

/** 更新自动分润配置 */
export function updateAutoShare(data) {
  return request.Put('/profitShare/autoConfig', data)
}

/** 删除自动分润配置 */
export function deleteAutoShare(id) {
  return request.Delete(`/profitShare/autoConfig/${id}`)
}

/** 更新自动分润配置状态 */
export function updateAutoShareStatus(data) {
  return request.Put('/profitShare/autoConfig/status', data)
}

/** 获取可分润的产品 */
export function getAutoShareProductList(companyId) {
  const appStore = useAppStore()
  return request.Get('/profitShare/autoConfig/availableProduct/list', { params: { companyId:companyId || appStore.companyId } })
}
