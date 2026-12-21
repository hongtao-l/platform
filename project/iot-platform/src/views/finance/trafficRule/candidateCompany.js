/**
 * 「添加企业」候选列表 · 归一化 / 筛选 / 结果文案（纯函数模块）
 *
 * 为什么单独抽一个模块（页面设计 v8 / 技术方案 v13 §4.4.2）：
 * 候选来源改为 `GET /company/getRelatedCompanies` 的 `data.subCompanies`，该端点
 * **一次返回全量、不分页、不支持后端搜索**，因此筛选与「已添加/已跳过」的结果提示
 * 全部落在前端。这类逻辑出错是**静默**的——筛选漏项会让运营以为企业不存在，
 * 计数错会让提示与实际写入量不符，所以收口到本模块并由 `candidateCompany.test.js` 守住。
 */

/** 待归一化行是否为空 */
function isEmpty(v) {
    return v === null || v === undefined || v === ''
}

/**
 * 把 `subCompanies` 归一化为表格行：丢弃无 companyId 的脏数据、按 companyId 去重、名称去首尾空白。
 * 去重是必要的 —— 重复行会让同一企业出现两次，勾选后 companyIds 里出现重复项。
 *
 * @param {Array<{companyId?: string|number, companyName?: string}>} subCompanies
 * @returns {Array<{companyId: string, companyName: string}>}
 */
export function buildCandidates(subCompanies) {
    if (!Array.isArray(subCompanies)) return []
    const seen = new Set()
    const rows = []
    for (const item of subCompanies) {
        if (!item) continue
        const companyId = isEmpty(item.companyId) ? '' : String(item.companyId).trim()
        if (!companyId || seen.has(companyId)) continue
        seen.add(companyId)
        rows.push({
            companyId,
            companyName: isEmpty(item.companyName) ? '' : String(item.companyName).trim(),
        })
    }
    return rows
}

/**
 * 前端筛选（点「查询」后生效，与关联企业 Drawer 同一口径）
 *
 * @param {Array<{companyId: string, companyName: string}>} rows
 * @param {number|string} searchType 1=企业名称（默认）、2=企业ID
 * @param {string} keyword 关键字（忽略首尾空白与大小写）
 * @returns {Array} 过滤后的行；关键字为空时原样返回
 */
export function filterCandidates(rows, searchType, keyword) {
    const list = Array.isArray(rows) ? rows : []
    const kw = String(keyword ?? '').trim().toLowerCase()
    if (!kw) return list
    const useId = Number(searchType) === 2
    return list.filter(item => {
        const field = useId ? item?.companyId : item?.companyName
        return String(field ?? '').toLowerCase().includes(kw)
    })
}

/**
 * 添加结果提示（对应后端 `{ added, skipped }`）
 *
 * 语义（技术方案 v13 §4.4.3）：
 *   - `added > 0`            → 成功；`skipped > 0` 时补一句「M 个已在本规则中已跳过」
 *   - `added = 0 && skipped > 0` → 幂等重复提交，提示而非成功
 *   - 两者皆为 0             → 理论不可达（每条所选企业非新增即跳过），兜底为中性提示
 *
 * **兼容分支（重要）**：后端未返回 `data` 时（旧版本后端/网关未更新，其生成 Handler 以
 * `xhttp.JsonBaseResponseCtx(ctx, w, nil)` 返回，`data` 字段被省略）无法判断明细，
 * 此时回落为中性「添加成功」——**绝不能提示「没有需要添加的企业」**：那会让用户以为没生效而
 * 重复提交，而库里其实已经写入成功（由后端 `code === 0` 已经证明成功，只是没有明细）。
 *
 * 注意：企业已属**其他**规则时后端返回 `code !== 0` 并拒绝整批，不走本函数。
 *
 * @param {number} added 实际新增条数（缺失表示后端未返回明细）
 * @param {number} skipped 已在本配置被跳过的条数
 * @returns {{ type: 'success'|'info', text: string }}
 */
export function addResultMessage(added, skipped) {
    const hasDetail = added !== undefined && added !== null && skipped !== undefined && skipped !== null
    if (!hasDetail) {
        return { type: 'success', text: '添加成功' }
    }
    const a = Number(added) || 0
    const s = Number(skipped) || 0
    if (a > 0) {
        return {
            type: 'success',
            text: s > 0 ? `已添加 ${a} 个企业，${s} 个已在本规则中已跳过` : `已添加 ${a} 个企业`,
        }
    }
    if (s > 0) return { type: 'info', text: '所选企业已在本规则中' }
    return { type: 'info', text: '没有需要添加的企业' }
}
