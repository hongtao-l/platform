import { request } from '@/utils/request.js'

/**
 * 获取应用推荐位列表
 * @returns {Promise}
 */
export function getAppRecommendSlots() {
  return request.Get('/recommend/slot/appList', {
    meta: {  },
  })
}

/**
 * 获取推荐位列表
 * @param {string} appCode - 应用标识
 * @returns {Promise}
 */
export function getRecommendSlotList(appCode) {
  return request.Get('/recommend/slot/list', {
    params: { appCode },
    meta: {  },
  })
}

/**
 * 创建推荐位
 * @param {Object} data - 推荐位数据
 * @returns {Promise}
 */
export function createRecommendSlot(data) {
  return request.Post('/recommend/slot/create', data, {
    meta: {  },
  })
}

/**
 * 更新推荐位
 * @param {Object} data - 推荐位数据
 * @returns {Promise}
 */
export function updateRecommendSlot(data) {
  return request.Post('/recommend/slot/update', data, {
    meta: {  },
  })
}

/**
 * 删除推荐位
 * @param {number} id - 推荐位ID
 * @returns {Promise}
 */
export function deleteRecommendSlot(id) {
  return request.Delete(`/recommend/slot/delete`, {}, {
    params: { id },
    meta: {  },
  })
}

/**
 * 获取推荐位策略列表
 * @param {number} slotId - 推荐位ID
 * @returns {Promise}
 */
export function getRecommendStrategyList(slotCode) {
  return request.Get('/recommend/strategy/list', {
    params: { slotCode },
    meta: {  },
  })
}

/**
 * 创建推荐位策略
 * @param {Object} data - 策略数据
 * @returns {Promise}
 */
export function createRecommendStrategy(data) {
  return request.Post('/recommend/strategy/create', data, {
    meta: {  },
  })
}

/**
 * 更新推荐位策略
 * @param {Object} data - 策略数据
 * @returns {Promise}
 */
export function updateRecommendStrategy(data) {
  return request.Post('/recommend/strategy/update', data, {
    meta: {  },
  })
}

/**
 * 获取推荐位策略详情
 * @param {number} id - 策略ID
 * @returns {Promise}
 */
export function getRecommendStrategyDetail(id) {
  return request.Get(`/recommendation/strategy/${id}`, {
    meta: {  },
  })
}

/**
 * 删除推荐位策略
 * @param {number} id - 策略ID
 * @returns {Promise}
 */
export function deleteRecommendStrategy(id) {
  return request.Delete('/recommend/strategy/delete', {}, {
    params: { id },
    meta: {  },
  })
}

/**
 * 获取推荐位漏斗列表
 * @param {number} slotId - 推荐位ID
 * @returns {Promise}
 */
export function getRecommendFunnelList(slotCode) {
  return request.Get('/recommend/funnel/list', {
    params: { slotCode },
    meta: {  },
  })
}

/**
 * 根据推荐位获取漏斗列表
 * @param {string} slotCode - 推荐位编码
 * @returns {Promise}
 */
export function getStrategyFunnelList(slotCode) {
  return request.Get('/recommend/strategy/funnels', {
    params: { slotCode },
    meta: {  },
  })
}

/**
 * 创建推荐位漏斗
 * @param {Object} data - 漏斗数据
 * @returns {Promise}
 */
export function createRecommendFunnel(data) {
  return request.Post('/recommend/funnel/create', data, {
    meta: {  },
  })
}

/**
 * 更新推荐位漏斗
 * @param {Object} data - 漏斗数据
 * @returns {Promise}
 */
export function updateRecommendFunnel(data) {
  return request.Post('/recommend/funnel/update', data, {
    meta: {  },
  })
}

/**
 * 删除推荐位漏斗
 * @param {number} id - 漏斗ID
 * @returns {Promise}
 */
export function deleteRecommendFunnel(id) {
  return request.Delete('/recommend/funnel/delete', {}, {
    params:{ id },
    meta: {  },
  })
}

// ========== 模板管理 ==========

/**
 * 获取推荐位模板列表
 * @returns {Promise}
 */
export function getRecommendTemplateList() {
  return request.Get('/recommend/template/list', { meta: {} })
}

/**
 * 创建推荐位模板
 * @param {Object} data - { code, name, image }
 * @returns {Promise}
 */
export function createRecommendTemplate(data) {
  return request.Post('/recommend/template/create', data, { meta: {} })
}

/**
 * 更新推荐位模板
 * @param {Object} data - { id, name?, image? }
 * @returns {Promise}
 */
export function updateRecommendTemplate(data) {
  return request.Post('/recommend/template/update', data, { meta: {} })
}

/**
 * 删除推荐位模板
 * @param {number} id - 模板ID
 * @returns {Promise}
 */
export function deleteRecommendTemplate(id) {
  return request.Delete('/recommend/template/delete', {}, { params: { id }, meta: {} })
}

// ========== 场景模版（套餐升级对比弹窗） ==========

/**
 * 获取场景模版列表
 * @param {string} appCode - 应用标识
 * @returns {Promise}
 */
export function getSceneTemplateList(appCode) {
  return request.Get('/recommend/sceneTemplate/list', { params: { appCode }, meta: {} })
}

/**
 * 获取场景模版详情
 * @param {number} id - 模版ID
 * @returns {Promise}
 */
export function getSceneTemplateDetail(id) {
  return request.Get('/recommend/sceneTemplate/detail', { params: { id }, meta: {} })
}

/**
 * 创建场景模版
 * @param {Object} data - { appCode, code, name, type, content, colors, images }
 * @returns {Promise}
 */
export function createSceneTemplate(data) {
  return request.Post('/recommend/sceneTemplate/create', data, { meta: {} })
}

/**
 * 更新场景模版
 * @param {Object} data - { id, name, colors, images, content, version }
 * @returns {Promise}
 */
export function updateSceneTemplate(data) {
  return request.Post('/recommend/sceneTemplate/update', data, { meta: {} })
}

/**
 * 场景模版启用/停用（立即生效）
 * @param {Object} data - { id, status }
 * @returns {Promise}
 */
export function updateSceneTemplateStatus(data) {
  return request.Post('/recommend/sceneTemplate/status', data, { meta: {} })
}

/**
 * 场景模版变更历史
 * @param {number} id - 模版ID
 * @returns {Promise}
 */
export function getSceneTemplateHistory(id) {
  return request.Get('/recommend/sceneTemplate/history', { params: { id }, meta: {} })
}

/**
 * AI 翻译场景模版文案（15 种语言）
 * @param {Object} data - { content: { 1: { title, mainTitle, subTitle, buttonText } } }
 * @returns {Promise}
 */
export function translateSceneTemplate(data) {
  return request.Post('/recommend/sceneTemplate/translate', data, { meta: {} })
}

/* ---------------- 文案库 ---------------- */

/**
 * 文案类别列表
 * @returns {Promise} - [{ id, name, desc }]
 */
export function getCopyCategoryList() {
  return request.Get('/recommend/copyLibrary/categoryList', { meta: {} })
}

/**
 * 新增文案类别
 * @param {Object} data - { name, desc }
 * @returns {Promise}
 */
export function createCopyCategory(data) {
  return request.Post('/recommend/copyLibrary/categoryCreate', data, { meta: {} })
}

/**
 * 某类别下的文案套列表
 * @param {string} categoryId - 文案类别ID
 * @returns {Promise}
 */
export function getCopySetList(categoryId) {
  return request.Get('/recommend/copyLibrary/list', { params: { categoryId }, meta: {} })
}

/**
 * 创建/更新文案套
 * @param {Object} data - { id, name, categoryId, status, content }
 * @returns {Promise}
 */
export function saveCopySet(data) {
  return request.Post('/recommend/copyLibrary/save', data, { meta: {} })
}

/**
 * 文案套启用/停用
 * @param {Object} data - { id, status }
 * @returns {Promise}
 */
export function updateCopySetStatus(data) {
  return request.Post('/recommend/copyLibrary/status', data, { meta: {} })
}

/**
 * AI 翻译文案套（15 种语言）
 * @param {Object} data - { content: { 1: { title, mainTitle, subTitle, buttonText } } }
 * @returns {Promise}
 */
export function translateCopySet(data) {
  return request.Post('/recommend/copyLibrary/translate', data, { meta: {} })
}
