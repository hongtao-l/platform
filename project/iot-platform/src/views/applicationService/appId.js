/**
 * AppID 表单规则（与后端 internal/pkg/app_id_generator.go 保持一致）。
 *
 * 接口预生成的 AppID 由 55 个字符组成：大小写字母 + 2~9，排除易混淆的 I/L/O/0/1。
 * 创建「App 版本」时允许用户修改内容，但长度必须与接口返回位数一致；
 * 精确位数的校验放在这里，后端只做 16~24 位的范围兜底。
 */

export const APP_ID_CHARSET =
  'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'

/** 判断字符串是否全部落在 AppID 允许字符集内 */
export function isValidAppIdChars(value) {
  if (!value) return false
  return [...String(value)].every((ch) => APP_ID_CHARSET.includes(ch))
}

/**
 * 校验用户修改后的 AppID。
 *
 * @param {string} value 用户输入
 * @param {number} expectedLength 接口返回的 AppID 位数（0/空表示尚未获取）
 * @returns {string} 空串表示通过，否则为错误提示
 */
export function validateAppId(value, expectedLength) {
  const v = value == null ? '' : String(value)
  if (!v) return '请输入 AppID'
  if (expectedLength && v.length !== expectedLength) {
    return `AppID 长度必须为 ${expectedLength} 位`
  }
  if (!isValidAppIdChars(v)) {
    return 'AppID 只能包含字母和数字（不含 I、O、i、l、o、0、1）'
  }
  return ''
}
