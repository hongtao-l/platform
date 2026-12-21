import { request } from '@/utils/request.js'

/**
 * 获取用户分群列表
 * @param {number} type - 分群类型 
 * @returns {Promise}
 */
export function getUserSegmentList(type) {
  return request.Get('/user/segment/list', {
    params:{type},
    meta: {  },
  })
}

/**
 * 新增用户分群
 * @param {Object} data - { type, name, code, description, ruleType }
 * @returns {Promise}
 */
export function addUserSegment(data) {
  // alova 签名是 Post(url, data, config)：第二个参数是请求体，
  // 不能写成 { data }，否则实际提交 {"data":{...}}，后端报 field "type" is not set
  return request.Post('/user/segment', data, {
    meta: {  },
  })
}

/**
 * 更新用户分群（名称、描述、规则类型；编码与类型不可变更）
 * @param {Object} data - { id, name, description, ruleType }
 * @returns {Promise}
 */
export function updateUserSegment(data) {
  return request.Put('/user/segment', data, {
    meta: {  },
  })
}

/**
 * 删除用户分群
 * @param {number} id - 分群ID
 * @returns {Promise}
 */
export function deleteUserSegment(id) {
  return request.Delete(`/user/segment/${id}`, undefined, {
    meta: {  },
  })
}

/**
 * 查看分群绑定策略
 * @param {number} segmentId - 用户分群ID
 * @returns {Promise}
 */
export function getUserSegmentBindStrategies(segmentId) {
  return request.Get('/user/segment/bindStrategies', {
    params: { segmentId },
    meta: {  },
  })
}
