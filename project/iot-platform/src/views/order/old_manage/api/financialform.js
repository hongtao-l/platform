import { request } from '@/utils/request.js'
import { getToken, getLegacyServer } from '@/stores/legacy-login.js'

const legacyMeta = { notMessage: true, server: 'oldManagePlatform' }

function legacyGet(url, params) {
  return request.Get(url, {
    params,
    meta: legacyMeta,
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

function legacyPost(url, data) {
  return request.Post(url, data, {
    meta: legacyMeta,
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 查询增值服务列表
export function getBenefitsList(query) {
  return legacyGet('/adminClient/order/benefits/list', query)
}

// 获取增值服务状态下拉
export function selectStatusMenu(query) {
  return legacyGet('/adminClient/order/benefits/menu', query)
}

// 获取增值服务退款
export function refund(query) {
  return legacyGet('/adminClient/order/benefits/refund', query)
}

// 获取增值服务退款信息
export function refundInfo(query) {
  return legacyGet('/adminClient/order/benefits/refundInfo', query)
}

// 获取流量列表
export function getFlowList(query) {
  return legacyGet('/adminClient/order/flow/list', query)
}

// 获取流量状态列表
export function getFlowMenu(query) {
  return legacyGet('/adminClient/order/flow/menu', query)
}

// 增值服务订单-货币、支付方式下拉
export function getMenu(query) {
  return legacyGet('/adminClient/order/benefits/getMenu', query)
}

// 查询生效应用下拉
export function selectAppMenu(query) {
  return legacyGet('/adminClient/order/benefits/selectAppMenu', query)
}

// 查询支付通道下拉
export function selectPlatformMenu(query) {
  return legacyGet('/adminClient/order/benefits/selectPlatformMenu', query)
}

// 查询收款方式下拉
export function cashInMenu(query) {
  return legacyGet('/adminClient/order/benefits/cashInMenu', query)
}

// 获取企业下拉框数据
export function deptMenu(query) {
  return legacyGet('/adminClient/order/benefits/deptMenu', query)
}

// 增值服务订单详情
export function getBenefitsOrderInfo(query) {
  return legacyGet('/adminClient/order/benefits/orderinfo', query)
}

// 用户表格配置
export function getBenefitsSetting(query) {
  return legacyGet('/adminClient/order/benefits/user/setting', query)
}

// 保存用户表格配置
export function getBenefitsSettingUpdate(data) {
  return legacyPost('/adminClient/order/benefits/user/setting/saveOrUpdate', data)
}

// 查询整机产品的下拉列表
export function getProductList(params) {
  return legacyGet('/enterpriseClient/productmanage/device/selectDeviceEntityMenu', { ...params, column: 'COMPLETE_MACHINE' })
}

// 导出增值服务订单
export function exportBenefitsData(params) {
  return request.Post('/adminClient/order/benefits/exportBenefitsData',
    params,
    {
      meta: { notMessage: true, server: 'oldManagePlatform', requestType: 'blob' },
      headers: { Authorization: 'Bearer ' + (getToken() || '') },
    })
}

// 导出4G流量订单
export function exportFlowList(params) {
  return request.Get('/adminClient/order/flow/listExport', {
    params,
    meta: { notMessage: true, server: 'oldManagePlatform', requestType: 'blob' },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}
