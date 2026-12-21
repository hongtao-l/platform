import { describe, it, expect } from 'vitest'
import {
    buildUsageTypeOptions,
    buildMerchantOptions,
    formatPoolTag,
    formatPoolNames,
    USAGE_TYPE_SELF,
    USAGE_TYPE_TRANSFER,
} from '../usageTypeOptions.js'

function optionByValue(options, value) {
    return options.find(item => item.value === value)
}

describe('buildUsageTypeOptions', () => {
    it('带池卡商（poolId>0）禁用「调拨流量卡」，自用仍可选', () => {
        const options = buildUsageTypeOptions(true)
        expect(optionByValue(options, USAGE_TYPE_TRANSFER).disabled).toBe(true)
        expect(optionByValue(options, USAGE_TYPE_SELF).disabled).toBeFalsy()
    })

    it('无池卡商（poolId=0）「调拨流量卡」可选', () => {
        const options = buildUsageTypeOptions(false)
        expect(optionByValue(options, USAGE_TYPE_TRANSFER).disabled).toBe(false)
        expect(optionByValue(options, USAGE_TYPE_SELF).disabled).toBeFalsy()
    })

    it('未选择卡商（undefined/null）视为无池，调拨可选', () => {
        for (const value of [undefined, null]) {
            const options = buildUsageTypeOptions(value)
            expect(optionByValue(options, USAGE_TYPE_TRANSFER).disabled).toBe(false)
        }
    })

    it('用途取值固定：自用=1、调拨=2', () => {
        const options = buildUsageTypeOptions(false)
        expect(options.map(item => item.value)).toEqual([USAGE_TYPE_SELF, USAGE_TYPE_TRANSFER])
        expect(options.map(item => item.label)).toEqual(['自用流量卡', '调拨流量卡'])
    })
})

describe('buildMerchantOptions', () => {
    it('直接使用接口返回的 poolName，供标签展示', () => {
        const options = buildMerchantOptions([
            { id: 1, merchantName: '甲卡商', signStatus: 1, poolId: 10, poolName: '华东流量池' },
            { id: 2, merchantName: '乙卡商', signStatus: 1, poolId: 0, poolName: '' },
        ])
        expect(options.map(item => item.poolId)).toEqual([10, 0])
        expect(options.map(item => item.poolName)).toEqual(['华东流量池', ''])
    })

    it('poolId=0 时忽略接口可能残留的 poolName', () => {
        const options = buildMerchantOptions([
            { id: 1, merchantName: '甲卡商', signStatus: 1, poolId: 0, poolName: '不应展示' },
        ])
        expect(options[0].poolName).toBe('')
    })

    it('poolName 缺失时为空，标签降级为「流量池」', () => {
        const options = buildMerchantOptions([
            { id: 1, merchantName: '甲卡商', signStatus: 1, poolId: 99 },
        ])
        expect(options[0].poolName).toBe('')
    })

    it('未验签/验签失败的卡商给出前缀并禁用', () => {
        const options = buildMerchantOptions([
            { id: 1, merchantName: '待验签卡商', signStatus: 0, poolId: 0 },
            { id: 2, merchantName: '失败卡商', signStatus: 2, poolId: 0 },
            { id: 3, merchantName: '通过卡商', signStatus: 1, poolId: 5 },
        ])
        expect(options[0].label).toBe('【待验签】待验签卡商')
        expect(options[1].label).toBe('【验签失败】失败卡商')
        expect(options[0].disabled).toBe(true)
        expect(options[1].disabled).toBe(true)
        expect(options[2].disabled).toBe(false)
    })

    it('空/未加载卡商列表返回空数组', () => {
        expect(buildMerchantOptions(undefined)).toEqual([])
        expect(buildMerchantOptions(null)).toEqual([])
    })
})

describe('formatPoolTag', () => {
    it('有池名称时展示「流量池（名称）」', () => {
        expect(formatPoolTag('华东流量池')).toBe('流量池（华东流量池）')
    })

    it('无池名称时降级为「流量池」', () => {
        expect(formatPoolTag('')).toBe('流量池')
        expect(formatPoolTag(undefined)).toBe('流量池')
    })
})

describe('formatPoolNames', () => {
    it('单个池名称展示「流量池（名称）」', () => {
        expect(formatPoolNames(['华东流量池'])).toBe('流量池（华东流量池）')
    })

    it('多个池名称用「、」连接', () => {
        expect(formatPoolNames(['华东流量池', '华南流量池'])).toBe('流量池（华东流量池、华南流量池）')
    })

    it('空/含空值时降级为「流量池」', () => {
        expect(formatPoolNames([])).toBe('流量池')
        expect(formatPoolNames(undefined)).toBe('流量池')
        expect(formatPoolNames(['', null])).toBe('流量池')
    })
})
