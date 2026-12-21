/**
 * 触发浏览器 CSV 下载
 * @param {string} content - CSV 内容字符串
 * @param {string} filename - 文件名（含时间戳）
 */
export function downloadCSV(content, filename) {
  const BOM = '\uFEFF'
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/** 生成时间戳后缀 YYYYMMDD_HHmmss */
function timestamp() {
  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
}

/**
 * 非法设备 CSV（单列）
 * @param {string[]} invalidList - 非法 License/DID 列表
 * @param {1|2} targetType - 1=License, 2=DID
 */
export function downloadInvalidDeviceCSV(invalidList, targetType) {
  const header = targetType === 2 ? '非法DID' : '非法LICENSE'
  const rows = [header, ...invalidList]
  const filename = `非法设备_${timestamp()}.csv`
  downloadCSV(rows.map(r => `"${r}"`).join('\n'), filename)
}

/**
 * 非法用户 CSV（单列）
 * @param {{target: string, reason: string}[]} invalidList
 * @param {1|2|3|4} targetType - 用户方向选择 License/DID 时表头用设备语义；默认用户语义
 */
export function downloadInvalidUserCSV(invalidList, targetType) {
  let header = '非法用户账号'
  if (targetType === 1) header = '非法LICENSE'
  else if (targetType === 2) header = '非法DID'
  const rows = [header, ...invalidList.map(i => i.target)]
  const filename = `非法用户_${timestamp()}.csv`
  downloadCSV(rows.map(r => `"${r}"`).join('\n'), filename)
}

/**
 * 重复赠送 CSV（三列）
 * @param {{notGiftedTargets: string[], giftedTargets: {target: string, giftedCount: number}[]}} repeatResult
 * @param {'all'|'filter'} action
 * @param {1|2|3|4} targetType
 * @param {string} subject - 文件名主体：设备方向传'设备'，用户方向传'用户'
 */
export function downloadRepeatGiftCSV(repeatResult, action, targetType, subject = '设备') {
  const header = targetType === 1 ? 'License' : targetType === 2 ? 'DID' : 'UID/账号'
  const headerRow = `${header},已赠送次数,当前赠送`
  const rows = []

  // 已赠送的
  for (const item of (repeatResult.giftedTargets || [])) {
    const current = action === 'all' ? 1 : 0
    rows.push(`${item.target},${item.giftedCount},${current}`)
  }
  // 未赠送的
  for (const target of (repeatResult.notGiftedTargets || [])) {
    rows.push(`${target},0,1`)
  }

  const suffix = action === 'all' ? '全部开通' : '过滤'
  const filename = `已赠送${subject}_${suffix}_${timestamp()}.csv`
  downloadCSV([headerRow, ...rows].join('\n'), filename)
}
