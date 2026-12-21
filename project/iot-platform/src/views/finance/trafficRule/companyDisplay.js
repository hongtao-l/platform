/**
 * 「关联企业」抽屉 · 展示口径（纯函数模块）
 *
 * 为什么单独抽一个模块（技术方案 v39 §4.4.1 / 页面设计 v35）：
 * 别名是**可为空**的字段（`company.alias_name` 迁移 `032` 中 `DEFAULT NULL`），
 * 未设置别名时后端返回**空串**。这里出错是**静默**的 —— 空串直接渲染在表格里就是一片留白，
 * 运营看不出到底是「这家企业没设别名」还是「页面渲染挂了」，而这两件事的处理方式完全不同。
 * 故空值统一收口为占位符 `—`，与同模块「国家精细价」列、「关联企业（首个）」列同口径。
 */

/** 无值占位符（全模块统一用全角破折号，不用空串、不用 `-`） */
export const EMPTY_ALIAS_PLACEHOLDER = '—'

/**
 * 「企业别名」列的展示值：有别名去首尾空白后原样返回，无别名返回 `—`。
 *
 * @param {{ aliasName?: string }} record 后端 `TrafficConfigCompanyItem`
 * @returns {string}
 */
export function displayAlias(record) {
    if (record === null || record === undefined) return EMPTY_ALIAS_PLACEHOLDER
    const alias = String(record.aliasName ?? '').trim()
    return alias || EMPTY_ALIAS_PLACEHOLDER
}

/**
 * 「企业名称」列的展示值（**主行**）。
 *
 * 名称理论上必填，但仍兜底：接口异常返回空名时，主行不能是空白 ——
 * 否则这一行看起来像「只有一串企业ID、没有企业」。
 *
 * @param {{ companyName?: string }} record
 * @returns {string}
 */
export function displayCompanyName(record) {
    if (record === null || record === undefined) return EMPTY_ALIAS_PLACEHOLDER
    const name = String(record.companyName ?? '').trim()
    return name || EMPTY_ALIAS_PLACEHOLDER
}

/**
 * 「企业名称」列的**次行**（企业ID）。
 *
 * v35 用户指令：「把企业ID放到企业名称列的名称下面」—— ID 从独立列移到名称列下方。
 * **必须仍然渲染**：本表支持按企业ID 精确搜索，若次行不显示 ID，搜出来的行就无法核对
 * 到底是不是这家企业（搜索结果失去可验证性）。
 *
 * 返回空串表示**不渲染次行**（而不是渲染一个空的次行 `<div>`）：
 * `companyId` 是移除操作的入参，理论上必有值；无值时渲染空 div 只会白白多撑 2px 行高。
 *
 * @param {{ companyId?: string|number }} record
 * @returns {string} 企业ID 文本；无值时为空串（调用方据此 `v-if` 跳过整个次行）
 */
export function displayCompanyId(record) {
    if (record === null || record === undefined) return ''
    const id = String(record.companyId ?? '').trim()
    return id
}
