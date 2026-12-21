import { request } from '@/utils/request.js'
import { getToken, getLegacyServer } from '@/stores/legacy-login.js'

function legacyMeta() { return { notMessage:true, server: getLegacyServer() } }

// 内部封装：自动注入老平台 token
function legacyGet(url, params) {
  return request.Get(url, {
    params,
    meta: legacyMeta(),
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

function legacyPost(url, data) {
  return request.Post(url, data, {
    meta: legacyMeta(),
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 查询授权订单列表
export function selectFinancialFormListPage(query) {
  return legacyGet('/enterpriseClient/financialForm/selectFinancialFormListPage', query)
}

// 查询所属产品
export function selectProductMenu(query) {
  return legacyGet('/enterpriseClient/financialForm/selectProductMenu', query)
}

// 查询增值服务列表
export function getBenefitsList(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/list', query)
}

// 获取增值服务状态下拉
export function selectStatusMenu(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/menu', query)
}

// 获取增值服务退款
export function refund(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/refund', query)
}

// 获取增值服务退款信息
export function refundInfo(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/refundInfo', query)
}

// 获取流量列表
export function getFlowList(query) {
  return legacyGet('/enterpriseClient/financialForm/flow/list', query)
}

// 获取流量状态列表
export function getFlowMenu(query) {
  return legacyGet('/enterpriseClient/financialForm/flow/menu', query)
}

// 增值服务订单-货币、支付方式下拉
export function getMenu(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/getMenu', query)
}

// 增值服务订单-订单数量统计图
export function selectOrderNumberEchartsTotal(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/selectOrderNumberEchartsTotal', query)
}

// 增值服务订单-订单金额统计图
export function selectOrderPriceEchartsTotal(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/selectOrderPriceEchartsTotal', query)
}

// 增值服务订单-生效应用
export function selectAppMenu(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/selectAppMenu', query)
}

// 增值服务订单-支付渠道
export function selectPlatformMenu(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/selectPlatformMenu', query)
}

// 增值服务订单详情
export function getBenefitsOrderInfo(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/orderinfo', query)
}

// 用户表格配置
export function getBenefitsSetting(query) {
  return legacyGet('/enterpriseClient/financialForm/benefits/user/setting', query)
}

// 保存用户表格配置
export function getBenefitsSettingUpdate(data) {
  return legacyPost('/enterpriseClient/financialForm/benefits/user/setting/saveOrUpdate', data)
}

// 查询整机产品的下拉列表
export function getProductList(params) {
  return legacyGet('/enterpriseClient/productmanage/device/selectDeviceEntityMenu', { ...params, column: 'COMPLETE_MACHINE' })
}

// 查询增值服务订单统计
export function getAppOrderListSum(params) {
  return legacyGet('/enterpriseClient/financialForm/benefits/listSum', params)
}

// 导出增值服务订单
export function exportBenefitsData(data) {
  const formData = new FormData()
  Object.keys(data).forEach(key => { if (data[key] !== '' && data[key] !== undefined && data[key] !== null) formData.append(key, data[key]) })
  return request.Post('/enterpriseClient/financialForm/benefits/exportBenefitsData', formData,{
    meta: { notMessage: true, server: getLegacyServer(), requestType: 'blob' },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 导出增值服务订单
export function exportForuGBenefitsData(data) {
  const formData = new FormData()
  Object.keys(data).forEach(key => { if (data[key] !== '' && data[key] !== undefined &&data[key] !== undefined && data[key] !== null) formData.append(key, data[key]) })
  return request.Post('/enterpriseClient/financialForm/flow/listExport', formData,{
    meta: { notMessage: true, server: getLegacyServer(), requestType: 'blob' },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}
