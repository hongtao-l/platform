import { describe, it, expect } from 'vitest'
import { isLegacyTradeOriginalAmount } from '../tradeRecord.js'

/**
 * `isLegacyTradeOriginalAmount` 回归护栏（收支明细「交易原价」历史数据口径）
 *
 * 2026-11-11 收支类型列方案改为「不换行 + 加宽列」（列宽 140→230）后，
 * 原 `splitTradeTypeLabel` 折行分段函数已移除，故这里只保留交易原价口径的
 * 既有护栏，防止「顺手清理」把它一起删掉。
 */

describe('isLegacyTradeOriginalAmount：交易原价历史口径', () => {
    it('2026-10-01 之前且原价为 0 的历史流水展示 "-"', () => {
        expect(isLegacyTradeOriginalAmount({ tradeOriginalAmount: 0, createdAt: 1700000000 })).toBe(true)
    })

    it('有原价（>0）时不视为历史流水', () => {
        expect(isLegacyTradeOriginalAmount({ tradeOriginalAmount: 100, createdAt: 1700000000 })).toBe(false)
    })

    it('空入参不抛错', () => {
        expect(isLegacyTradeOriginalAmount(null)).toBe(false)
        expect(isLegacyTradeOriginalAmount(undefined)).toBe(false)
    })
})
