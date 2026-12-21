import { describe, it, expect } from 'vitest'
import { buildDashboardTimeParams } from '../dashboardTime.js'

describe('buildDashboardTimeParams', () => {
  // 2026-09-24 / 2026-09-30 的「本地(CST)零点」时间戳
  const startLocal = 1790179200 // 2026-09-24 00:00:00 +08
  const endLocal = 1790697600 // 2026-09-30 00:00:00 +08

  it('utc 模式：本地零点 +28800，结束取次日零点再 +28800', () => {
    const { startTime, endTime } = buildDashboardTimeParams(startLocal, endLocal, 'utc')
    expect(startTime).toBe(1790208000) // 2026-09-24 00:00:00 UTC
    expect(endTime).toBe(1790812800) // 2026-10-01 00:00:00 UTC
  })

  it('utc8 模式：原样保留本地零点，仅结束 +24h', () => {
    const { startTime, endTime } = buildDashboardTimeParams(startLocal, endLocal, 'utc8')
    expect(startTime).toBe(1790179200)
    expect(endTime).toBe(1790784000) // 2026-10-01 00:00:00 +08
  })

  it('未传模式时默认按 UTC 处理', () => {
    const { startTime, endTime } = buildDashboardTimeParams(startLocal, endLocal)
    expect(startTime).toBe(1790208000)
    expect(endTime).toBe(1790812800)
  })

  it('无有效时间范围（全部）：返回空对象，不传时间参数', () => {
    expect(buildDashboardTimeParams(0, 0, 'utc')).toEqual({})
    expect(buildDashboardTimeParams(undefined, undefined, 'utc')).toEqual({})
    expect(buildDashboardTimeParams(null, null, 'utc8')).toEqual({})
  })
})
