import { describe, it, expect } from 'vitest'
import { buildRebillResultMessage, getSettleStatusMeta } from './settleStatus.js'

/**
 * 扣款状态展示口径（技术方案 4.6.1）
 *
 * 核心口径：**扣款状态只由 settleStatus 决定**，不得按 `totalAmount === 0` 分叉。
 * 金额为 0 的账单与普通账单走完全相同的状态流转 —— `isDeduct=true` 时后端置 1 已扣款
 * （0 元没有可扣的钱，不调用扣款、fail_reason 留空），展示「已扣款」才是准确的。
 */
describe('getSettleStatusMeta', () => {
    it('金额为 0 的账单按 settleStatus 显示：1 → 已扣款、0 → 待扣款', () => {
        expect(getSettleStatusMeta({ totalAmount: 0, settleStatus: 1 }).text).toBe('已扣款')
        expect(getSettleStatusMeta({ totalAmount: 0, settleStatus: 0 }).text).toBe('待扣款')
        expect(getSettleStatusMeta({ totalAmount: 0, settleStatus: 1 }).color).toBe('green')
    })

    it('金额为字符串 "0" 或缺失时同样只看 settleStatus（不按金额分叉）', () => {
        expect(getSettleStatusMeta({ totalAmount: '0', settleStatus: 1 }).text).toBe('已扣款')
        expect(getSettleStatusMeta({ settleStatus: 1 }).text).toBe('已扣款')
    })

    it('金额非 0 时按 settleStatus 映射：0 待扣款 / 1 已扣款 / 2 扣款失败', () => {
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 0 }).text).toBe('待扣款')
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 1 }).text).toBe('已扣款')
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 2 }).text).toBe('扣款失败')
    })

    it('仅「扣款失败」展示失败原因，已扣款/待扣款不展示', () => {
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 2, failReason: '余额不足' }).reason)
            .toBe('余额不足')
        // 非失败状态即使 failReason 有残留值也不展示
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 1, failReason: '历史残留原因' }).reason)
            .toBe('')
        expect(getSettleStatusMeta({ totalAmount: 0, settleStatus: 1, failReason: '历史残留原因' }).reason)
            .toBe('')
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 0, failReason: 'x' }).reason)
            .toBe('')
    })

    it('扣款失败但无原因时不抛错（reason 为空串，failReason 可能为 null）', () => {
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 2, failReason: null }).reason).toBe('')
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 2 }).reason).toBe('')
    })

    it('未知 settleStatus 回退为占位符，不显示错误状态', () => {
        expect(getSettleStatusMeta({ totalAmount: 100, settleStatus: 99 }).text).toBe('—')
    })

    it('账单对象为空时返回占位符（列表/详情初始化阶段可能为 null）', () => {
        expect(getSettleStatusMeta(null).text).toBe('—')
        expect(getSettleStatusMeta(undefined).text).toBe('—')
    })

    it('各状态返回可用的 a-tag 颜色', () => {
        expect(getSettleStatusMeta({ totalAmount: 0, settleStatus: 0 }).color).toBe('default')
        expect(getSettleStatusMeta({ totalAmount: 1, settleStatus: 1 }).color).toBe('green')
        expect(getSettleStatusMeta({ totalAmount: 1, settleStatus: 2 }).color).toBe('red')
    })
})

/**
 * 「重新出账」结果提示文案（技术方案 4.8 / 5.5）
 *
 * 核心陷阱：adjustDirection 的语义与资金方向相反 ——
 *   1 = 补扣（新金额更大，企业被多扣钱）
 *   2 = 退还（新金额更小，企业被退钱）
 * 写反了运营会以为「退了钱」而实际被多扣。这是动真金白银的提示，必须有单测钉住。
 */
describe('buildRebillResultMessage', () => {
    it('金额未变化时提示「应付金额未变化」，不提及补扣/退还', () => {
        const tip = buildRebillResultMessage({
            oldTotalAmount: 18842,
            newTotalAmount: 18842,
            adjustAmount: 0,
            adjustDirection: 0,
        })
        expect(tip.type).toBe('success')
        expect(tip.text).toContain('未变化')
        expect(tip.text).toContain('188.42')
        expect(tip.text).not.toContain('补扣')
        expect(tip.text).not.toContain('退还')
    })

    it('adjustDirection=1（补扣）必须提示"已补扣"，绝不能说成退还', () => {
        const tip = buildRebillResultMessage({
            oldTotalAmount: 18842,
            newTotalAmount: 20117,
            adjustAmount: 1275,
            adjustDirection: 1,
        })
        expect(tip.type).toBe('success')
        expect(tip.text).toContain('已补扣')
        expect(tip.text).toContain('12.75')
        expect(tip.text).toContain('188.42')
        expect(tip.text).toContain('201.17')
        expect(tip.text).not.toContain('退还')
    })

    it('adjustDirection=2（退还）必须提示"已退还"，绝不能说成补扣', () => {
        const tip = buildRebillResultMessage({
            oldTotalAmount: 20117,
            newTotalAmount: 18842,
            adjustAmount: 1275,
            adjustDirection: 2,
        })
        expect(tip.type).toBe('success')
        expect(tip.text).toContain('已退还')
        expect(tip.text).not.toContain('补扣')
    })

    it('金额有变化但方向未知时给出 warning 并要求核对，不猜测资金动作', () => {
        const tip = buildRebillResultMessage({
            oldTotalAmount: 100,
            newTotalAmount: 200,
            adjustAmount: 100,
            adjustDirection: 9,
        })
        expect(tip.type).toBe('warning')
        expect(tip.text).toContain('核对')
        expect(tip.text).not.toContain('补扣')
        expect(tip.text).not.toContain('退还')
    })

    it('金额缺字段/为 null 时不抛错，按 0 处理', () => {
        const tip = buildRebillResultMessage({ adjustAmount: 0 })
        expect(tip.text).toContain('0.00')
        expect(buildRebillResultMessage(null).type).toBe('warning')
    })
})
