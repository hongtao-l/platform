import { describe, expect, it } from 'vitest'
import { chargeConfigText, fmtGB3, rangeText } from './gbFormat.js'

// 设备流量统计 · 展示口径纯函数测试（与 cost/trafficBill/*.test.js 同一约定：纯模块级测试）

describe('fmtGB3', () => {
    it('固定 3 位小数', () => {
        expect(fmtGB3(0)).toBe('0.000')
        expect(fmtGB3(1)).toBe('1.000')
        expect(fmtGB3(1.5)).toBe('1.500')
        expect(fmtGB3(120.1234)).toBe('120.123')
    })

    it('null / undefined / NaN / 非数值 兜底为 0.000', () => {
        expect(fmtGB3(null)).toBe('0.000')
        expect(fmtGB3(undefined)).toBe('0.000')
        expect(fmtGB3(NaN)).toBe('0.000')
        expect(fmtGB3('abc')).toBe('0.000')
    })

    it('数字字符串按数值格式化', () => {
        expect(fmtGB3('2.5')).toBe('2.500')
    })
})

describe('rangeText', () => {
    it('两端都给 → 区间', () => {
        expect(rangeText('2026-09-01', '2026-09-30')).toBe('2026-09-01 ~ 2026-09-30')
    })

    it('只给一端', () => {
        expect(rangeText('2026-09-01', '')).toBe('2026-09-01 ~')
        expect(rangeText('', '2026-09-30')).toBe('~ 2026-09-30')
    })

    it('都为空 → 全部', () => {
        expect(rangeText('', '')).toBe('全部')
        expect(rangeText(undefined, undefined)).toBe('全部')
    })
})

describe('chargeConfigText', () => {
    it('已配置 / 未配置', () => {
        expect(chargeConfigText(true)).toBe('已配置')
        expect(chargeConfigText(false)).toBe('未配置')
        expect(chargeConfigText(undefined)).toBe('未配置')
    })
})
