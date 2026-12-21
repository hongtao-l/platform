/**
 * 收费配置列表 · 搜索参数拼装（纯函数模块）
 *
 * 为什么单独抽一个模块（技术方案 v38 §4.3.1.1 / 页面设计 v34）：
 * 「空值不传参」这条口径是**静默**的 —— 空串照样传上去，后端走的是「无条件」分支，
 * 页面看起来没坏，但参数里多了一个无意义的 `companyName=`，排查线上问题时
 * 极易被误读成「用户在搜空字符串」。它不会抛异常，故收口到本模块并由 `configSearch.test.js` 守住。
 *
 * 注：原「首个关联企业名」展示口径（`pickConfigCompanyName`）已随列表该列移除而删除（v40）。
 */

/**
 * 拼装收费配置列表的请求参数。
 *
 * 规则：`companyName` / `companyId` 在**去掉首尾空白后为空时不传**（不传 ≠ 传空串）。
 * `page` / `pageSize` 一律传（`0` / `undefined` 是调用方的问题，不在本函数兜底）。
 *
 * @param {{ page?: number, pageSize?: number, name?: string, companyName?: string, companyId?: string }} input
 * @returns {{ page: number, pageSize: number, name?: string, companyName?: string, companyId?: string }}
 */
export function buildConfigListParams(input = {}) {
    const params = {
        page: input.page,
        pageSize: input.pageSize,
    }
    // 规则名称（既有能力）：同样遵守「空不传」，避免历史行为被本次改动影响
    appendIfPresent(params, 'name', input.name)
    appendIfPresent(params, 'companyName', input.companyName)
    appendIfPresent(params, 'companyId', input.companyId)
    return params
}

/**
 * 把「有值」的筛选条件写入 params。
 *
 * 企业ID **不做** trim 之外的归一化（后端是精确匹配，大小写敏感由数据决定，
 * 前端擅自 `toLowerCase()` 会把 `CMP_A` 变成 `cmp_a` 而查不到 —— 精确匹配字段禁止在客户端"帮忙"）。
 *
 * @param {Record<string, unknown>} params
 * @param {string} key
 * @param {unknown} value
 */
function appendIfPresent(params, key, value) {
    if (value === null || value === undefined) return
    const text = String(value).trim()
    if (text === '') return
    params[key] = text
}
