// 区域定价模板维护 —— 纯函数（抽屉与「区域定价模板管理」弹窗共用，便于单测）

/** 归一化国家覆盖：忽略前端内部字段（如 __key），统一 countryCode/priceUsd，并按国家码排序便于比较 */
export function normalizeOverrides(list) {
    return (list || [])
        .map(o => ({ countryCode: o?.countryCode || '', priceUsd: Number(o?.priceUsd) || 0 }))
        .sort((a, b) => a.countryCode.localeCompare(b.countryCode))
}

/**
 * 两套单套区域定价配置是否「内容一致」（只比 默认价 + 国家覆盖，忽略 templateId 等标记字段）
 * @param {{defaultPriceUsd?: number, overrides?: Array}} a
 * @param {{defaultPriceUsd?: number, overrides?: Array}} b
 */
export function regionalConfigEquals(a, b) {
    if ((Number(a?.defaultPriceUsd) || 0) !== (Number(b?.defaultPriceUsd) || 0)) return false
    const oa = normalizeOverrides(a?.overrides)
    const ob = normalizeOverrides(b?.overrides)
    if (oa.length !== ob.length) return false
    return oa.every((x, i) => x.countryCode === ob[i].countryCode && x.priceUsd === ob[i].priceUsd)
}

/**
 * 模板下拉选中态校正：
 * 仅当「所选模板存在、且其区域定价与当前表单内容一致」时才保留 `templateId`，否则回退 0（= 自定义）。
 * 覆盖两种降级场景：① 模板被删除；② **模板的区域定价被修改**（当前表单是旧快照，继续显示该模板会误导）。
 * ⚠️ 模板对两个定价块**通用**（不按 `pricingType` 过滤），故此处**不校验类型**。
 * ⚠️ 只决定 templateId，绝不涉及价格 —— 快照语义下 defaultPriceUsd / overrides 由调用方原样保留。
 * @param {Array} list 页面级共享模板库
 * @param {{templateId?: number, defaultPriceUsd?: number, overrides?: Array}} formBlock 当前定价块的表单对象
 * @returns {number} 校正后的 templateId（0 = 自定义）
 */
export function matchTemplateId(list, formBlock) {
    const block = formBlock || {}
    const id = Number(block.templateId) || 0
    if (!id) return 0
    const tpl = (list || []).find(t => Number(t.id) === id)
    if (!tpl) return 0
    return regionalConfigEquals(block, tpl.regionalPricing) ? id : 0
}

/**
 * 单套区域定价是否已配置（海外默认价 > 0 或 国家覆盖非空）
 * @param {{defaultPriceUsd?: number, overrides?: Array}} cfg
 */
export function hasRegionalConfig(cfg) {
    return !!cfg && (Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0)
}
