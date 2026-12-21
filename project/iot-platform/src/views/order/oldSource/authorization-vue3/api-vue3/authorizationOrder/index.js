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

function legacyPost(url, data) {
  return request.Post(url, data, {
    meta: legacyMeta(),
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 获取发起授权订单列表
export const getAuthListAPI = () => {
  return legacyGet('/enterpriseClient/authorder/authlist')
}

// 发起授权 - 获取企业列表
export const getDeptList = () => {
  return legacyGet('/enterpriseClient/authorder/authdcorplist')
}

// 获取授权信息
export const getAuthInfoAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/authinfo', params)
}

// 发起授权
export const initAuthAPI = (data) => {
  return request.Post('/enterpriseClient/authorder/initauth', data, {
    meta: { server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 修改授权
export const editAuthAPI = (data) => {
  return request.Post('/enterpriseClient/authorder/editauth', data, {
    meta: { server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 查询授权的配置产品
export const getAuthProductAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/authproductquery', params)
}

// 删除授权信息
export const deleteAuthAPI = (params) => {
  return request.Get('/enterpriseClient/authorder/deleteauth', {
    params,
    meta: { server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 搜索授权产品
export const searchAuthProductAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/authaddproductquery', params)
}

// 添加授权产品
export const addAuthProductAPI = (data) => {
  return request.Post('/enterpriseClient/authorder/addauthproduct', data, {
    meta: { server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 移除授权产品
export const removeAuthProductAPI = (data) => {
  return request.Post('/enterpriseClient/authorder/delauthproduct', data, {
    meta: { server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 获取被授权订单列表
export const getAuthOrderListAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/authdorderquery', params)
}

// 获取App企业下拉框
export const getAppCorpListAPI = () => {
  return legacyGet('/enterpriseClient/authorder/appcorpquerybox', { type: 0 })
}

// 获取所属应用下拉框
export const getAppIdsListAPI = () => {
  return legacyGet('/enterpriseClient/authorder/appidsquerybox', { type: 0 })
}

// 获取设备企业下拉框
export const getDeviceCorpListAPI = () => {
  return legacyGet('/enterpriseClient/authorder/devicecorpquerybox', { type: 0 })
}

// 查询对外授权订单列表
export const getExternalAuthOrderListAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/queryauthorder', params)
}

// 获取被授权订单的用户配置
export const getAuthOrderSettingAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/authdorderquery/setting', params)
}

// 修改被授权订单的用户配置
export const updateAuthOrderSettingAPI = (data) => {
  return request.Post('/enterpriseClient/authorder/authdorderquery/setting/saveOrUpdate', data, {
    meta: { notMessage: true, server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 获取对外授权订单的用户配置
export const getExternalAuthOrderSettingAPI = (params) => {
  return legacyGet('/enterpriseClient/authorder/queryauthorder/setting', params)
}

// 修改对外授权订单的用户配置
export const updateExternalAuthOrderSettingAPI = (data) => {
  return request.Post('/enterpriseClient/authorder/queryauthorder/setting/saveOrUpdate', data, {
    meta: { notMessage: true, server: getLegacyServer() },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 导出被授权订单
export const exportAuthOrderAPI = (params) => {
  const formData = new FormData()
  Object.keys(params).forEach(key => { if (params[key] !== '' && params[key] !== undefined && params[key] !== null) formData.append(key, params[key]) })
  return request.Post('/enterpriseClient/authorder/authdorderqueryExport', formData, {
    meta: { notMessage: true, server: getLegacyServer(), requestType: 'blob' },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

// 导出对外授权订单
export const exportExternalAuthOrderAPI = (params) => {
  const formData = new FormData()
  Object.keys(params).forEach(key => { if (params[key] !== '' && params[key] !== undefined && params[key] !== null) formData.append(key, params[key]) })
  return request.Post('/enterpriseClient/authorder/queryauthorderExport', formData, {
    meta: { notMessage: true, server: getLegacyServer(), requestType: 'blob' },
    headers: { Authorization: 'Bearer ' + (getToken() || '') },
  })
}

