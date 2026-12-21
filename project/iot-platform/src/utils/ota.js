/**
 * 计算两个时间之间的所有半点时刻（XX:30）
 * 用于固件静默升级的推送时间点展示
 *
 * @param {string} startTime - 开始时间，格式 HH:mm:ss
 * @param {string} endTime   - 结束时间，格式 HH:mm:ss
 * @returns {string[]} 半点时间数组，如 ['01:30', '02:30']
 *
 * @example
 * getHalfHourPoints('01:15:00', '03:00:00') // → ['01:30', '02:30']
 */
export function getHalfHourPoints(startTime, endTime) {
  if (!startTime || !endTime) return []

  const toSeconds = (str) => {
    const [h, m, s = 0] = str.split(':').map(Number)
    return h * 3600 + m * 60 + s
  }

  const start = toSeconds(startTime)
  const end = toSeconds(endTime)

  // 找到第一个 >= start 的 XX:30
  const startHour = Math.floor(start / 3600)
  const firstCandidate = startHour * 3600 + 30 * 60
  let current = firstCandidate >= start ? firstCandidate : firstCandidate + 3600

  const result = []
  while (current <= end) {
    const h = Math.floor(current / 3600) % 24
    const m = Math.floor((current % 3600) / 60)
    result.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    current += 3600
  }

  return result
}
