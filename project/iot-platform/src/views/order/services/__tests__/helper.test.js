import { describe, it, expect } from 'vitest'
import {
    orderSourceTags,
    applicationDirectionTags,
    orderSourceExportText,
    applicationDirectionExportText,
    subscriptionTag,
    paymentMethodText,
} from '../helper.js'

describe('orderSourceTags', () => {
    it('赠送-企业赠送：赠送 + 企业赠送', () => {
        expect(orderSourceTags({ orderInternalType: 2, orderInternalSubType: 1 }))
            .toEqual([{ label: '赠送', color: 'default' }, { label: '企业赠送', color: 'default' }])
    })

    it('赠送-平台赠送：赠送 + 平台赠送', () => {
        expect(orderSourceTags({ orderInternalType: 2, orderInternalSubType: 2 }).map(t => t.label))
            .toEqual(['赠送', '平台赠送'])
    })

    it('赠送-无子类型兜底：仅赠送', () => {
        expect(orderSourceTags({ orderInternalType: 2 }).map(t => t.label)).toEqual(['赠送'])
    })

    it('购买-常规购买：购买 + 常规购买', () => {
        const tags = orderSourceTags({ orderInternalType: 1, orderInternalSubType: 1 })
        expect(tags.map(t => t.label)).toEqual(['购买', '常规购买'])
    })

    it('购买-活动专享：购买 + 活动专享', () => {
        const tags = orderSourceTags({ orderInternalType: 1, orderInternalSubType: 2, orderType: 3 })
        expect(tags.map(t => t.label)).toEqual(['购买', '活动专享'])
    })

    it('购买-活动专享-单次解锁：三行 tag', () => {
        const tags = orderSourceTags({ orderInternalType: 1, orderInternalSubType: 2, orderType: 4 })
        expect(tags.map(t => t.label)).toEqual(['购买', '活动专享', '单次解锁事件记录'])
    })

    it('存量无值：空数组', () => {
        expect(orderSourceTags({})).toEqual([])
    })
})

describe('applicationDirectionTags', () => {
    it('用户：单 tag', () => {
        expect(applicationDirectionTags({ applicationDirection: 2 }).map(t => t.label)).toEqual(['用户'])
    })

    it('设备-单设备：两行 tag', () => {
        expect(applicationDirectionTags({ applicationDirection: 1, orderType: 1 }).map(t => t.label)).toEqual(['设备', '单设备'])
    })

    it('设备-多设备：两行 tag', () => {
        expect(applicationDirectionTags({ applicationDirection: 1, orderType: 2 }).map(t => t.label)).toEqual(['设备', '多设备'])
    })

    it('设备-未知子类型：仅设备', () => {
        expect(applicationDirectionTags({ applicationDirection: 1, orderType: 0 }).map(t => t.label)).toEqual(['设备'])
    })

    it('无值：空数组', () => {
        expect(applicationDirectionTags({})).toEqual([])
    })
})

describe('导出文案（"-" 拼接）', () => {
    it('订单来源', () => {
        expect(orderSourceExportText({ orderInternalType: 2, orderInternalSubType: 1 })).toBe('赠送-企业赠送')
        expect(orderSourceExportText({ orderInternalType: 2, orderInternalSubType: 2 })).toBe('赠送-平台赠送')
        expect(orderSourceExportText({ orderInternalType: 2 })).toBe('赠送')
        expect(orderSourceExportText({ orderInternalType: 1, orderInternalSubType: 1 })).toBe('购买-常规购买')
        expect(orderSourceExportText({ orderInternalType: 1, orderInternalSubType: 2, orderType: 3 })).toBe('购买-活动专享')
        expect(orderSourceExportText({ orderInternalType: 1, orderInternalSubType: 2, orderType: 4 })).toBe('购买-活动专享-单次解锁事件记录')
        expect(orderSourceExportText({})).toBe('-')
    })

    it('应用方向', () => {
        expect(applicationDirectionExportText({ applicationDirection: 2 })).toBe('用户')
        expect(applicationDirectionExportText({ applicationDirection: 1, orderType: 1 })).toBe('设备-单设备')
        expect(applicationDirectionExportText({ applicationDirection: 1, orderType: 2 })).toBe('设备-多设备')
        expect(applicationDirectionExportText({ applicationDirection: 1, orderType: 0 })).toBe('设备')
        expect(applicationDirectionExportText({})).toBe('-')
    })
})

describe('subscriptionTag', () => {
    it('1：订阅', () => {
        expect(subscriptionTag(1)).toEqual({ label: '订阅', color: 'processing' })
    })

    it('2：非订阅', () => {
        expect(subscriptionTag(2)).toEqual({ label: '非订阅', color: 'default' })
    })

    it('0/空：非订阅', () => {
        expect(subscriptionTag(0).label).toBe('非订阅')
        expect(subscriptionTag(undefined).label).toBe('非订阅')
    })
})

describe('paymentMethodText', () => {
    it('1：企业自收款', () => {
        expect(paymentMethodText(1)).toBe('企业自收款')
    })

    it('2：平台代收款', () => {
        expect(paymentMethodText(2)).toBe('平台代收款')
    })

    it('0/未知：-', () => {
        expect(paymentMethodText(0)).toBe('-')
        expect(paymentMethodText(undefined)).toBe('-')
    })
})
