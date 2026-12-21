// 分润导入错误消息解析（纯函数，便于单测）
// 后端错误消息格式：<=20 个用「、」连接；>20 个只返回前 20 个并追加「 等共N台」

export const MAX_LICENSE_ERROR_DISPLAY = 20

const TOTAL_SUFFIX_RE = /\s*等共\s*(\d+)\s*台$/

/**
 * 解析后端 License 校验错误消息，前端仅展示前 20 个，超出时追加「等共 N 台」提示。
 * @param {string} msg 后端返回的错误消息
 * @returns {{ total: number, licenses: string[], text: string }}
 */
export function parseLicenseErrorMsg(msg) {
  const raw = typeof msg === 'string' ? msg : ''
  const totalMatch = raw.match(TOTAL_SUFFIX_RE)
  const totalFromMsg = totalMatch ? Number(totalMatch[1]) : 0
  const listPart = totalMatch ? raw.slice(0, totalMatch.index) : raw

  const allLicenses = listPart
    .split('、')
    .map((item) => item.trim())
    .filter(Boolean)

  const total = totalFromMsg > 0 ? totalFromMsg : allLicenses.length
  const licenses = allLicenses.slice(0, MAX_LICENSE_ERROR_DISPLAY)
  const text = total > MAX_LICENSE_ERROR_DISPLAY
    ? `${licenses.join('、')} 等共 ${total} 台`
    : licenses.join('、')

  return { total, licenses, text }
}
