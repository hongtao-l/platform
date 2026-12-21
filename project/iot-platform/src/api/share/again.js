import { request } from '@/utils/request.js'

/** 获取分润再分配列表 */
export function getShareAgainList(params) {
  return request.Get('/profitShare/batch/childCompany/list', {
    params,
  })
}

/** 获取分润上级企业/产品列表
 * @param {number|string} type 企业类型：1app分润、2分润再分配
 * @param {string} [companyId] 平台管理账号指定企业ID
 */
export function getFromCompanyProductList(type, companyId) {
  return request.Get('/profitShare/batch/searchCondition', { params: { type, companyId: companyId || undefined } })
}

/** 获取再分润子列表（展开行） */
export function getShareAgainSubList(params) {
  return request.Get('/finance/profitShare/redistribution/sub/list', {
    params,
  })
}

/** 添加再分润 */
export function addShareAgain(data) {
  return request.Post('/finance/profitShare/redistribution', data)
}

/** 删除再分润 */
export function deleteShareAgain(id) {
  return request.Delete(`/finance/profitShare/redistribution/${id}`)
}

/** 获取分润设备列表 */
export function getShareDeviceList(params) {
  return request.Get('/finance/profitShare/device/list', {
    params,
  })
}

/** 导出分润设备列表 */
export function exportShareDeviceList(params) {
  return request.Get('/finance/profitShare/device/export', {
    params,
    meta: { requestType: 'blob' },
  })
}
