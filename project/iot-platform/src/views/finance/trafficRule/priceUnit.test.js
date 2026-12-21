import { describe, it, expect } from 'vitest'
import { fen2yuanInput, formatRate, isPositivePrice, overseaCnyTipText, yuan2fen } from './priceUnit.js'

/**
 * 收费配置表单「元/美元 ↔ 分」换算口径（页面设计 v6「单价单位口径」）
 *
 * 核心陷阱：后端 `default_price_cny` / `default_price_usd` / `country_price[].price`
 * 都是 **int 分/G**，而表单按 UI 稿输入「元/美元」。换算漏乘或漏除 100：
 * - 漏乘（提交 0.80 当分）→ 单价被存成 0.008 元/G，平台**少收 100 倍**；
 * - 漏除（回显 80 当元）→ 单价显示 80 元/G，运营看到的价格是实际的 100 倍。
 * 两者都不报错、不崩溃，只让计费静默出错 —— 单元测试是唯一防线。
 */
describe('fen2yuanInput（分 → 元/美元，表单回显）', () => {
    it('按 100 进制换算：80 分 = 0.8 元、12 分 = 0.12 美元', () => {
        expect(fen2yuanInput(80)).toBe(0.8)
        expect(fen2yuanInput(12)).toBe(0.12)
        expect(fen2yuanInput(1)).toBe(0.01)
        expect(fen2yuanInput(0)).toBe(0)
    })

    it('字符串数字也要能换算（接口金额可能被序列化成字符串）', () => {
        expect(fen2yuanInput('80')).toBe(0.8)
    })

    it('空值 / 非法值回落 0，不得产生 NaN（否则表单回显 NaN）', () => {
        expect(fen2yuanInput(null)).toBe(0)
        expect(fen2yuanInput(undefined)).toBe(0)
        expect(fen2yuanInput('')).toBe(0)
        expect(fen2yuanInput('abc')).toBe(0)
    })
})

describe('yuan2fen（元/美元 → 分，提交）', () => {
    it('按 100 进制换算：0.8 元 = 80 分、0.12 美元 = 12 分、1 美元 = 100 分', () => {
        expect(yuan2fen(0.8)).toBe(80)
        expect(yuan2fen(0.12)).toBe(12)
        expect(yuan2fen(1)).toBe(100)
        expect(yuan2fen(0)).toBe(0)
    })

    it('浮点误差必须四舍五入：0.29 元 = 29 分（0.29 * 100 = 28.999999999999996）', () => {
        expect(yuan2fen(0.29)).toBe(29)
        expect(yuan2fen(1.15)).toBe(115)
    })

    it('空值回落 0；字符串数字可换算', () => {
        expect(yuan2fen(undefined)).toBe(0)
        expect(yuan2fen(null)).toBe(0)
        expect(yuan2fen('')).toBe(0)
        expect(yuan2fen('0.8')).toBe(80)
    })
})

describe('元 ↔ 分 往返一致', () => {
    it('对整分金额往返换算必须无损（回显后再提交不得丢分）', () => {
        for (const fen of [0, 1, 12, 29, 80, 100, 150, 1234, 999999]) {
            expect(yuan2fen(fen2yuanInput(fen))).toBe(fen)
        }
    })
})

describe('formatRate（汇率展示）', () => {
    it('2 位小数以内补足 2 位（对齐 UI 稿「按汇率 7.20 折算」）', () => {
        expect(formatRate(7.2)).toBe('7.20')
        expect(formatRate(7)).toBe('7.00')
        expect(formatRate('7.2')).toBe('7.20')
    })

    it('超过 2 位小数原样精确展示，不得截断成 2 位（提示汇率必须与实际计费汇率一致）', () => {
        expect(formatRate(7.2355)).toBe('7.2355')
        expect(formatRate(7.0001)).toBe('7.0001')
    })

    it('非法 / 非正汇率返回空串', () => {
        expect(formatRate(0)).toBe('')
        expect(formatRate(-1)).toBe('')
        expect(formatRate(undefined)).toBe('')
        expect(formatRate('abc')).toBe('')
    })
})

describe('isPositivePrice（国家精细价不允许填 0）', () => {
    it('0 一律判为不合法（数字 0 与字符串 "0"）——填 0 等于该国流量免费', () => {
        expect(isPositivePrice(0)).toBe(false)
        expect(isPositivePrice('0')).toBe(false)
        expect(isPositivePrice(0.0)).toBe(false)
    })

    it('负数 / 非数字判为不合法', () => {
        expect(isPositivePrice(-1)).toBe(false)
        expect(isPositivePrice('-0.01')).toBe(false)
        expect(isPositivePrice('abc')).toBe(false)
    })

    it('正数合法：0.01（= 1 分，precision=2 下的最小值）/ 1 / 字符串数字', () => {
        expect(isPositivePrice(0.01)).toBe(true)
        expect(isPositivePrice(1)).toBe(true)
        expect(isPositivePrice('0.12')).toBe(true)
    })

    it('空值返回 true，把「必填」交给 required 规则（避免同一字段弹两条错误）', () => {
        expect(isPositivePrice(undefined)).toBe(true)
        expect(isPositivePrice(null)).toBe(true)
        expect(isPositivePrice('')).toBe(true)
    })

    it('通过校验的取值换算后必 ≥ 1 分（不会落库成 0 分单价）', () => {
        for (const v of [0.01, 0.12, 1, 9.99]) {
            expect(isPositivePrice(v)).toBe(true)
            expect(yuan2fen(v)).toBeGreaterThanOrEqual(1)
        }
    })
})

describe('overseaCnyTipText（海外默认单价实时折算提示）', () => {
    it('12 分（0.12 美元）× 7.2 汇率 ≈ ¥ 0.86/G（UI 稿文案）', () => {
        expect(overseaCnyTipText(12, 7.2)).toBe('按汇率 7.20 折算 ≈ ¥ 0.86/G')
    })

    it('换算基于「分」：80 分 × 1 汇率 = ¥ 0.80/G（若漏除 100 会显示 ¥ 80.00/G）', () => {
        expect(overseaCnyTipText(80, 1)).toBe('按汇率 1.00 折算 ≈ ¥ 0.80/G')
    })

    it('单价或汇率缺失 / 为 0 / 为负时不展示提示（不显示「≈ ¥ 0.00/G」）', () => {
        expect(overseaCnyTipText(undefined, 7.2)).toBe('')
        expect(overseaCnyTipText(12, undefined)).toBe('')
        expect(overseaCnyTipText(12, 0)).toBe('')
        expect(overseaCnyTipText(0, 7.2)).toBe('')
        expect(overseaCnyTipText(-12, 7.2)).toBe('')
    })

    it('高精度汇率按精确值提示', () => {
        expect(overseaCnyTipText(100, 7.2355)).toBe('按汇率 7.2355 折算 ≈ ¥ 7.24/G')
    })
})
