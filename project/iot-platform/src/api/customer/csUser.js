import { request } from '@/utils/request.js'

// 客服账号下拉（坐席配置使用）
export function getCsUserOptions(data = {}) {
  return request.Post('/cs/account/options', data, { meta: {} })
}
