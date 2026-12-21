/**
 * 将请求参数序列化为查询字符串，数组值展开为**重复 key**。
 *
 * 背景：后端（go-zero）的数组型 form 参数只接受重复 key（`?a=1&a=2`），
 * 而 alova 3.5.1 的 `buildCompletedURL` 用模板字符串拼接参数（`${key}=${params[key]}`），
 * 数组会被 `Array.prototype.toString()` 压成逗号分隔单值（`a=1,2`），
 * 导致 go-zero 在 `strconv.ParseUint` 处报 `invalid syntax`。
 *
 * 用法：alova 的 `params` 支持传字符串并原样拼到 URL 上，故含数组时整体转字符串。
 *
 * @param {unknown} params 原始参数对象（其它类型原样返回）
 * @returns {unknown} 含数组时返回查询字符串；否则原样返回入参，保持原有行为
 */
export function serializeQueryParams(params) {
  if (!params || typeof params !== 'object') return params

  const keys = Object.keys(params)
  if (!keys.some((key) => Array.isArray(params[key]))) return params

  const parts = []
  keys.forEach((key) => {
    const values = Array.isArray(params[key]) ? params[key] : [params[key]]
    values.forEach((item) => {
      if (item === undefined || item === null || item === '') return
      parts.push(`${key}=${item}`)
    })
  })
  return parts.join('&')
}
