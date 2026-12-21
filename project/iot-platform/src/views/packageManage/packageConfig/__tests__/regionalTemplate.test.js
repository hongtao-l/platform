import { describe, it, expect } from 'vitest'
import { matchTemplateId, regionalConfigEquals, normalizeOverrides, hasRegionalConfig } from '../regionalTemplate.js'

// 区域定价模板维护：下拉选中态校正 + 配置比对/判空
//
// 核心交互：抽屉里选中的模板「被删除 / 被改价」后，下拉必须自动回退「自定义」、价格保留。
// 模板对两个定价块**通用**（不按 pricingType 过滤），故选中态校正**不校验类型**。

describe('matchTemplateId', () => {
    const list = [
        { id: 1, name: 'A', pricingType: 'nonSub', regionalPricing: { defaultPriceUsd: 100, overrides: [] } },
        { id: 2, name: 'B', pricingType: 'sub', regionalPricing: { defaultPriceUsd: 200, overrides: [{ countryCode: 'US', priceUsd: 250 }] } },
    ]

    it('命中（id 存在、内容一致）→ 保留原 id', () => {
        expect(matchTemplateId(list, { templateId: 1, defaultPriceUsd: 100, overrides: [] })).toBe(1)
        expect(matchTemplateId(list, { templateId: '2', defaultPriceUsd: 200, overrides: [{ countryCode: 'US', priceUsd: 250 }] })).toBe(2)
    })

    it('模板被删除（id 不在列表）→ 回退 0（自定义）', () => {
        expect(matchTemplateId(list, { templateId: 999, defaultPriceUsd: 100 })).toBe(0)
    })

    it('跨类型也可选中（模板通用，不校验 pricingType）', () => {
        // 用「sub 模板 B」填「非订阅块」的内容 → 仍保留
        expect(matchTemplateId(list, { templateId: 2, defaultPriceUsd: 200, overrides: [{ countryCode: 'US', priceUsd: 250 }] })).toBe(2)
    })

    it('模板被改价（默认价变了，表单仍是旧快照）→ 回退 0', () => {
        expect(matchTemplateId(list, { templateId: 1, defaultPriceUsd: 999, overrides: [] })).toBe(0)
    })

    it('模板国家覆盖变了（表单仍是旧快照）→ 回退 0', () => {
        expect(matchTemplateId(list, { templateId: 2, defaultPriceUsd: 200, overrides: [{ countryCode: 'US', priceUsd: 999 }] })).toBe(0)
        expect(matchTemplateId(list, { templateId: 2, defaultPriceUsd: 200, overrides: [{ countryCode: 'JP', priceUsd: 250 }] })).toBe(0)
    })

    it('仅模板改名、内容未变 → 仍保留（名称不参与比对）', () => {
        const renamed = [{ id: 1, name: 'A-改名', regionalPricing: { defaultPriceUsd: 100, overrides: [] } }]
        expect(matchTemplateId(renamed, { templateId: 1, defaultPriceUsd: 100, overrides: [] })).toBe(1)
    })

    it('本就为「自定义」（id = 0 / 空 / 入参缺失）→ 0', () => {
        expect(matchTemplateId(list, { templateId: 0 })).toBe(0)
        expect(matchTemplateId(list, { templateId: undefined })).toBe(0)
        expect(matchTemplateId(list, null)).toBe(0)
    })

    it('空列表不抛错', () => {
        expect(matchTemplateId([], { templateId: 1, defaultPriceUsd: 100 })).toBe(0)
        expect(matchTemplateId(undefined, { templateId: 1, defaultPriceUsd: 100 })).toBe(0)
    })
})

describe('regionalConfigEquals / normalizeOverrides', () => {
    it('忽略 __key 等内部字段', () => {
        const a = { defaultPriceUsd: 100, overrides: [{ __key: 'x', countryCode: 'US', priceUsd: 120 }] }
        const b = { defaultPriceUsd: 100, overrides: [{ countryCode: 'US', priceUsd: 120 }] }
        expect(regionalConfigEquals(a, b)).toBe(true)
    })
    it('国家覆盖顺序不影响比较（按国家码排序）', () => {
        const a = { defaultPriceUsd: 0, overrides: [{ countryCode: 'US', priceUsd: 1 }, { countryCode: 'JP', priceUsd: 2 }] }
        const b = { defaultPriceUsd: 0, overrides: [{ countryCode: 'JP', priceUsd: 2 }, { countryCode: 'US', priceUsd: 1 }] }
        expect(regionalConfigEquals(a, b)).toBe(true)
    })
    it('默认价 / 覆盖价 / 覆盖数量不同 → false', () => {
        expect(regionalConfigEquals({ defaultPriceUsd: 1 }, { defaultPriceUsd: 2 })).toBe(false)
        expect(regionalConfigEquals({ overrides: [{ countryCode: 'US', priceUsd: 1 }] }, { overrides: [{ countryCode: 'US', priceUsd: 2 }] })).toBe(false)
        expect(regionalConfigEquals({ overrides: [{ countryCode: 'US', priceUsd: 1 }] }, { overrides: [] })).toBe(false)
    })
    it('空 / null 归一化不抛错', () => {
        expect(normalizeOverrides(undefined)).toEqual([])
        expect(regionalConfigEquals(null, { defaultPriceUsd: 0 })).toBe(true)
    })
})

describe('hasRegionalConfig', () => {
    it('默认价 > 0 → 已配置', () => {
        expect(hasRegionalConfig({ defaultPriceUsd: 100 })).toBe(true)
    })
    it('仅国家覆盖 → 已配置', () => {
        expect(hasRegionalConfig({ defaultPriceUsd: 0, overrides: [{ countryCode: 'US', priceUsd: 1 }] })).toBe(true)
    })
    it('两者皆空 / 入参缺失 → 未配置', () => {
        expect(hasRegionalConfig({ defaultPriceUsd: 0, overrides: [] })).toBe(false)
        expect(hasRegionalConfig(null)).toBe(false)
        expect(hasRegionalConfig(undefined)).toBe(false)
    })
})
