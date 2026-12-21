/**
 * 设备流量账单「扣款状态」展示口径
 *
 * settleStatus 取值 0待扣款 / 1已扣款 / 2扣款失败，**扣款状态只由 settleStatus 决定**，
 * 不按金额分叉：`totalAmount = 0` 的账单与普通账单走完全相同的状态流转 ——
 * `isDeduct=true` 时后端置 1 已扣款（0 元没有可扣的钱，不调用扣款、fail_reason 留空），
 * `isDeduct=false` 时保持 0 待扣款。
 *
 * 列表页与详情抽屉共用本函数，避免两处口径不一致。
 */

const STATUS_MAP = {
    0: { text: '待扣款', color: 'default' },
    1: { text: '已扣款', color: 'green' },
    2: { text: '扣款失败', color: 'red' },
}

/**
 * @param {object} bill 账单对象（含 settleStatus / failReason）
 * @returns {{ text: string, color: string, reason: string }} 状态文案、a-tag 颜色、失败原因
 */
export function getSettleStatusMeta(bill) {
    if (!bill) return { text: '—', color: 'default', reason: '' }
    const meta = STATUS_MAP[bill.settleStatus] || { text: '—', color: 'default' }
    return {
        text: meta.text,
        color: meta.color,
        // 仅扣款失败时展示原因
        reason: bill.settleStatus === 2 ? (bill.failReason || '') : '',
    }
}

/**
 * 「重新出账」结果提示文案。
 *
 * 后端按「原扣款流水不动 + 新增一条冲账调差流水」的方式补差，故提示必须让运营一眼看清
 * **金额是否变了、钱是补扣还是退还**，不能只说「成功」—— 这是会真实动账的操作。
 *
 * ⚠️ adjustDirection 的语义与费用方向相反，容易写错：
 *   1 = 补扣（新金额 > 原金额，企业被多扣钱）
 *   2 = 退还（新金额 < 原金额，企业被退钱）
 *   3 = **未调账**（原账单扣款状态非「已扣款」，后端按规则只更新账单数据，
 *       不扣款也不写收支明细）—— v29 新增，与 0（金额未变化）严格区分：
 *       0 表示「账已扣、差额恰好为 0」，3 表示「账没扣、按规则根本不该动账」。
 *       ⚠️ 3 时**即使 adjustAmount > 0 也必须说「未调账」**，绝不能说成补扣/退还 ——
 *       否则运营会以为钱已经收了。
 *
 * @param {object} res 后端响应 data
 * @returns {{ type: 'success'|'warning', text: string }} a-message 类型与文案
 */
export function buildRebillResultMessage(res) {
    if (!res) return { type: 'warning', text: '重新出账完成，但未返回结果' }
    const adjust = Number(res.adjustAmount) || 0
    const newTotal = fen2yuanText(res.newTotalAmount)
    const oldTotal = fen2yuanText(res.oldTotalAmount)
    const direction = Number(res.adjustDirection)

    // 未调账优先于一切金额分支：此时金额可能变了，但**钱一分没动**
    if (direction === 3) {
        return {
            type: 'success',
            text: `重新出账完成，应付 ¥${oldTotal} → ¥${newTotal}，账单未扣款，本次不调账`,
        }
    }

    if (adjust === 0) {
        return { type: 'success', text: `重新出账完成，应付金额未变化（¥${newTotal}）` }
    }
    const adjustText = fen2yuanText(adjust)
    if (direction === 1) {
        return {
            type: 'success',
            text: `重新出账完成，应付 ¥${oldTotal} → ¥${newTotal}，已补扣 ¥${adjustText}`,
        }
    }
    if (direction === 2) {
        return {
            type: 'success',
            text: `重新出账完成，应付 ¥${oldTotal} → ¥${newTotal}，已退还 ¥${adjustText}`,
        }
    }
    // 金额有变化但方向未知：不猜测资金动作，提示运营去收支明细核对
    return {
        type: 'warning',
        text: `重新出账完成，应付 ¥${oldTotal} → ¥${newTotal}，调差方向未知，请到收支明细核对`,
    }
}

/**
 * 「重新出账」二次确认文案。
 *
 * 该操作可能真实动账（多退少补、新增一条冲账流水、不可撤销），故确认框必须写明
 * **账单编号 / 账单日 / 当前应付 / 当前扣款状态**，并说明**本次会发生什么资金动作**。
 *
 * ⚠️ v29 口径：**只有「已扣款」账单会调账**。待扣款 / 扣款失败的账单，
 * 重新出账只更新账单数据（金额与明细），不扣款、不写收支明细 ——
 * 若文案仍写「将按重新统计的金额扣款」，运营会以为钱已经被收走。
 *
 * @param {object} record 账单行（serialNumber / date / totalAmount / settleStatus）
 * @returns {string} modal.confirm 的 content
 */
export function buildRebillConfirmContent(record) {
    const settleText = getSettleStatusMeta(record).text
    const head = `将按最新流量数据与当前收费配置重新统计「${record.serialNumber}」` +
        `（账单日 ${record.date}，当前应付 ¥${fen2yuanText(record.totalAmount)}，扣款状态：${settleText}），`
    // 注意判据是 settleStatus 本身，不是状态文案：`totalAmount = 0` 的账单只要
    // settleStatus 为 1（已扣款），仍走调账分支。
    const tail = Number(record.settleStatus) === 1
        ? '该账单已扣款，将按差额多退少补（新增一条冲账流水）。'
        : '该账单尚未扣款，本次只更新账单数据、不扣款也不写收支明细，欠款仍按原样保留（待扣款账单为终态，不会自动收取）。'
    return head + tail + '请确认后继续。'
}

/** 分 → 元展示（2 位小数），避免各调用点各自实现舍入口径 */
function fen2yuanText(fen) {
    return ((Number(fen) || 0) / 100).toFixed(2)
}
