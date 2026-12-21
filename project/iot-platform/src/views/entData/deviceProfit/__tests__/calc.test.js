import { describe, expect, it } from 'vitest'
import {
  calcBatchProfit,
  calcProductProfit,
  formatAmount,
  formatDays,
  formatSignedMoney,
  formatSignedProfit,
  profitClass,
} from '../utils/calc.js'

describe('设备盈亏分析 - 计算与格式化', () => {
  const assumption = { dayPrice: 6.5, rate: 7.3 }

  it('产品盈亏 = 双币种营收折算 - 时间成本 - License 成本', () => {
    const product = {
      revenue: { amountCny: 10000, amountUsd: 1000 },
      devCycleDays: 2,
      avgProduceCycleDays: 3,
      licenseCost: 1000,
    }
    // 100 + 10×7.3 - (2+3)×6.5 - 10 = 130.5
    expect(calcProductProfit(product, assumption)).toBe(130.5)
  })

  it('批次盈亏使用生产周期 + 销售周期 + 采购成本', () => {
    const batch = {
      revenue: { amountCny: 0, amountUsd: 0 },
      produceCycleDays: 1,
      salesCycleDays: 2,
      purchaseCost: 650,
    }
    // 0 - (1+2)×6.5 - 6.5 = -26
    expect(calcBatchProfit(batch, assumption)).toBe(-26)
  })

  it('缺失周期按 0 处理', () => {
    const product = {
      revenue: { amountCny: 100, amountUsd: 0 },
      devCycleDays: null,
      avgProduceCycleDays: null,
      licenseCost: 0,
    }
    expect(calcProductProfit(product, assumption)).toBe(1)
  })

  it('格式化金额/周期/盈亏', () => {
    expect(formatAmount(123456)).toBe('1,234.56')
    expect(formatDays(3)).toBe('3')
    expect(formatDays(3.26)).toBe('3.3')
    expect(formatDays(null)).toBe('-')
    expect(formatSignedProfit(1234.5)).toBe('+1,234.50')
    expect(formatSignedProfit(-1234.5)).toBe('-1,234.50')
    expect(formatSignedMoney(1234.5)).toBe('+¥1,234.50')
    expect(formatSignedMoney(-1234.5)).toBe('-¥1,234.50')
  })

  it('盈亏颜色：0 归为盈利', () => {
    expect(profitClass(0)).toBe('is-profit')
    expect(profitClass(0.01)).toBe('is-profit')
    expect(profitClass(-0.01)).toBe('is-loss')
  })
})
