/**
 * 数据看板时间参数换算（与「增值服务订单」页 OrderTab.getPayTimeParams 完全一致）
 *
 * @param {number} startSec 选择器起始日「本地零点」的秒级时间戳
 * @param {number} endSec   选择器结束日「本地零点」的秒级时间戳
 * @param {string} timezoneMode 'utc'（默认）| 'utc8'
 * @returns {{ startTime: number, endTime: number } | {}}
 *  - 无有效时间范围（前端「全部」）时返回 `{}`，即不传时间参数、由后端默认查询全部
 *  - startTime：utc 模式在本地零点上 +28800 转为 UTC 零点；utc8 模式原样
 *  - endTime：统一取「次日零点」（等价订单侧 getEndTimeStamp 的 +24h），utc 模式再 +28800
 */
const DAY_SECONDS = 24 * 60 * 60
const UTC_OFFSET_SECONDS = 8 * 60 * 60

export function buildDashboardTimeParams(startSec, endSec, timezoneMode = 'utc') {
  if (!startSec || !endSec) return {}
  let startTime = startSec
  let endTime = endSec + DAY_SECONDS
  if (timezoneMode === 'utc') {
    startTime += UTC_OFFSET_SECONDS
    endTime += UTC_OFFSET_SECONDS
  }
  return { startTime, endTime }
}
