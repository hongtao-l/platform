import { request } from '@/utils/request.js'

const meta = {}

// ==================== 商城位策略 ====================

/** 商城位策略列表（默认策略置顶） */
export function getMallStrategyV2List(params = {}) {
  return request.Get('/promo/mall/strategy/list', { params, meta })
}

/** 商城位策略详情（含规则） */
export function getMallStrategyV2Detail(id) {
  return request.Get(`/promo/mall/strategy/${id}`, { meta })
}

/** 新建商城位策略 */
export function addMallStrategyV2(data) {
  return request.Post('/promo/mall/strategy', data, { meta })
}

/** 更新商城位策略 */
export function updateMallStrategyV2(data) {
  return request.Put('/promo/mall/strategy', data, { meta })
}

/** 删除商城位策略 */
export function deleteMallStrategyV2(id) {
  return request.Delete(`/promo/mall/strategy/${id}`, {}, { meta })
}

/** 商城位策略规则 */
export function getMallStrategyV2Rules(id) {
  return request.Get(`/promo/mall/strategy/${id}/rules`, { meta })
}

/** 商城位策略规则整组保存 */
export function saveMallStrategyV2Rules(id, data) {
  return request.Put(`/promo/mall/strategy/${id}/rules`, data, { meta })
}

/** 商城位策略发布/暂停/恢复/结束 */
export function changeMallStrategyV2Status(id, action) {
  return request.Post(`/promo/mall/strategy/${id}/${action}`, {}, { meta })
}

// ==================== 套餐组合 ====================

/** 套餐组合列表 */
export function getComboList(params = {}) {
  return request.Get('/promo/combo/list', { params, meta })
}

/** 套餐组合详情 */
export function getComboDetail(id) {
  return request.Get(`/promo/combo/${id}`, { meta })
}

/** 新建套餐组合 */
export function addCombo(data) {
  return request.Post('/promo/combo', data, { meta })
}

/** 更新套餐组合 */
export function updateCombo(data) {
  return request.Put('/promo/combo', data, { meta })
}

/** 删除套餐组合 */
export function deleteCombo(id) {
  return request.Delete(`/promo/combo/${id}`, {}, { meta })
}

// ==================== 公共 ====================

/** 可投套餐（选品弹窗） */
export function getAvailablePackages(params = {}) {
  return request.Get('/promo/package/available', { params, meta })
}

/** 投放应用下拉 */
export function getPromoReleaseApps() {
  return request.Get('/promo/app/list', { meta })
}

// ==================== 套餐配置(new) ====================

/** 套餐配置列表（create_source=1） */
export function getPromoPackageList(params = {}) {
  return request.Get('/promo/package/list', { params, meta })
}

/** 新建套餐（create_source=1） */
export function addPromoPackage(data) {
  return request.Post('/promo/package', data, { meta })
}

/** 更新套餐（create_source=1） */
export function updatePromoPackage(data) {
  return request.Put('/promo/package', data, { meta })
}

/** 删除套餐（create_source=1） */
export function deletePromoPackage(packageId) {
  return request.Delete(`/promo/package/${packageId}`, {}, { meta })
}

/** 设置套餐所属组合（comboId=0 解绑，不覆盖套餐其他字段） */
export function bindPromoPackageCombo(data) {
  return request.Put('/promo/package/combo', data, { meta })
}

// ==================== 活动位策略 ====================

/** 活动位策略列表 */
export function getActivityStrategyV2List(params = {}) {
  return request.Get('/promo/activity/strategy/list', { params, meta })
}

/** 活动位策略详情（含规则） */
export function getActivityStrategyV2Detail(id) {
  return request.Get(`/promo/activity/strategy/${id}`, { meta })
}

/** 新建活动位策略 */
export function addActivityStrategyV2(data) {
  return request.Post('/promo/activity/strategy', data, { meta })
}

/** 更新活动位策略 */
export function updateActivityStrategyV2(data) {
  return request.Put('/promo/activity/strategy', data, { meta })
}

/** 删除活动位策略 */
export function deleteActivityStrategyV2(id) {
  return request.Delete(`/promo/activity/strategy/${id}`, {}, { meta })
}

/** 活动位策略规则 */
export function getActivityStrategyV2Rules(id) {
  return request.Get(`/promo/activity/strategy/${id}/rules`, { meta })
}

/** 活动位策略规则整组保存 */
export function saveActivityStrategyV2Rules(id, data) {
  return request.Put(`/promo/activity/strategy/${id}/rules`, data, { meta })
}

/** 活动位兜底开关 */
export function setActivityFallback(id, data) {
  return request.Post(`/promo/activity/strategy/${id}/fallback`, data, { meta })
}

/** 活动位策略发布/暂停/恢复/结束 */
export function changeActivityStrategyV2Status(id, action) {
  return request.Post(`/promo/activity/strategy/${id}/${action}`, {}, { meta })
}

// ==================== 活动地址库 ====================

/** 地址列表 */
export function getPromoAddressList() {
  return request.Get('/promo/activity/address/list', { meta })
}

/** 地址详情 */
export function getPromoAddressDetail(id) {
  return request.Get(`/promo/activity/address/${id}`, { meta })
}

/** 新增地址 */
export function addPromoAddress(data) {
  return request.Post('/promo/activity/address', data, { meta })
}

/** 更新地址 */
export function updatePromoAddress(data) {
  return request.Put('/promo/activity/address', data, { meta })
}

/** 删除地址 */
export function deletePromoAddress(id) {
  return request.Delete(`/promo/activity/address/${id}`, {}, { meta })
}

// ==================== 活动模版 ====================

/** 模版列表 */
export function getPromoTemplateList() {
  return request.Get('/promo/activity/template/list', { meta })
}

/** 模版详情 */
export function getPromoTemplateDetail(id) {
  return request.Get(`/promo/activity/template/${id}`, { meta })
}

/** 新增模版 */
export function addPromoTemplate(data) {
  return request.Post('/promo/activity/template', data, { meta })
}

/** 更新模版 */
export function updatePromoTemplate(data) {
  return request.Put('/promo/activity/template', data, { meta })
}

/** 删除模版 */
export function deletePromoTemplate(id) {
  return request.Delete(`/promo/activity/template/${id}`, {}, { meta })
}

// ==================== 字典（分类 / 标签） ====================

/** 业务分类列表（bizType 2活动 3活动地址 4活动模版） */
export function getPromoCategoryList(bizType) {
  return request.Get('/promo/dict/category/list', { params: { bizType }, meta })
}

/** 新增业务分类 */
export function addPromoCategory(data) {
  return request.Post('/promo/dict/category', data, { meta })
}

/** 更新业务分类 */
export function updatePromoCategory(data) {
  return request.Put('/promo/dict/category', data, { meta })
}

/** 删除业务分类 */
export function deletePromoCategory(id, bizType) {
  return request.Delete(`/promo/dict/category/${id}`, {}, { params: { bizType }, meta })
}

/**
 * 标签列表（bizType 1套餐 2活动 3活动地址 4活动模版）
 * labelKind：1 套餐描述标签、2 套餐标签，不传或 0 表示不限
 */
export function getPromoLabelList(bizType, labelKind) {
  const params = { bizType }
  if (labelKind) params.labelKind = labelKind
  return request.Get('/promo/dict/label/list', { params, meta })
}

/** 新增标签 */
export function addPromoLabel(data) {
  return request.Post('/promo/dict/label', data, { meta })
}

/** 更新标签 */
export function updatePromoLabel(data) {
  return request.Put('/promo/dict/label', data, { meta })
}

/** 删除标签 */
export function deletePromoLabel(id, bizType) {
  return request.Delete(`/promo/dict/label/${id}`, {}, { params: { bizType }, meta })
}

// ==================== 套餐文案 AI 翻译 ====================

/**
 * 把中文文案一键翻译为其余 16 种语言（只翻译不落库，确认后随套餐保存提交）
 * @param {{ text: string, maxLen?: number }} data
 * @returns {Promise} data.content 为 { 语言编号: 译文 }
 */
export function translatePromoPackageText(data) {
  return request.Post('/promo/package/translate', data, { meta })
}
