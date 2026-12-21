/**
 * 产品管理相关 API
 * 使用项目统一的请求方式
 */

import { request } from '@/utils/request.js'
import { getToken, getLegacyServer } from '@/stores/legacy-login.js'

function legacyMeta() { return { notMessage: true, server: getLegacyServer() } }

// 内部封装：自动注入老平台 token
function legacyGet(url, params) {
  return request.Get(url, {
    params,
    meta: legacyMeta(),
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

/**
 * 获取设备实体下拉菜单
 * @param {Object} params - 查询参数
 * @returns {Promise} 请求结果
 */
export function selectDeviceEntityMenu(params) {
  return legacyGet('/enterpriseClient/productmanage/device/selectDeviceEntityMenu', { ...params, column: 'productName' })
}

/**
 * 获取分销商下拉菜单
 * @param {Object} params - 查询参数
 * @returns {Promise} 请求结果
 */
export function selectDistributorMenu(params) {
  return legacyGet('/enterpriseClient/productmanage/device/selectDeviceEntityMenu', params)
}

