import { describe, it, expect } from 'vitest'
import { addResultMessage, buildCandidates, filterCandidates } from './candidateCompany.js'

/**
 * 「添加企业」候选列表纯函数（页面设计 v8 / 技术方案 v13 §4.4.2）
 *
 * 候选来源改为 `GET /company/getRelatedCompanies` 的 `subCompanies`，该端点一次返回全量、
 * 无分页无后端搜索，因此筛选、去重与结果提示全部在前端。出错都是**静默**的：
 * - 筛选漏项 → 运营以为企业不存在，转而去找后端排查；
 * - 未去重 → 同一企业出现两行，提交的 companyIds 含重复项；
 * - 计数文案错 → 提示的「已添加 N 个」与实际写入量不符（用户对不上账）。
 */
describe('buildCandidates（subCompanies → 表格行）', () => {
    it('保留顺序并归一化为 companyId/companyName 两列', () => {
        const rows = buildCandidates([
            { companyId: '1001', companyName: '企业一' },
            { companyId: '1002', companyName: '企业二' },
        ])
        expect(rows).toEqual([
            { companyId: '1001', companyName: '企业一' },
            { companyId: '1002', companyName: '企业二' },
        ])
    })

    it('按 companyId 去重（同一企业只留第一行）', () => {
        const rows = buildCandidates([
            { companyId: '1001', companyName: '企业一' },
            { companyId: '1001', companyName: '企业一（重复）' },
        ])
        expect(rows).toHaveLength(1)
        expect(rows[0].companyName).toBe('企业一')
    })

    it('丢弃无 companyId 的脏数据，并去掉首尾空白', () => {
        const rows = buildCandidates([
            { companyId: '', companyName: '空ID' },
            { companyName: '缺ID' },
            null,
            { companyId: ' 1003 ', companyName: ' 企业三 ' },
        ])
        expect(rows).toEqual([{ companyId: '1003', companyName: '企业三' }])
    })

    it('非数组入参（接口异常/空响应）返回空数组而非抛错', () => {
        expect(buildCandidates(undefined)).toEqual([])
        expect(buildCandidates(null)).toEqual([])
    })

    it('companyId 为数字时转为字符串（与 a-table row-key 口径一致）', () => {
        expect(buildCandidates([{ companyId: 1001, companyName: '企业一' }])[0].companyId).toBe('1001')
    })
})

describe('filterCandidates（点「查询」后的前端筛选）', () => {
    const rows = [
        { companyId: '1001', companyName: 'Acme 科技' },
        { companyId: '1002', companyName: '鹤梦云' },
        { companyId: '1003', companyName: 'acme 物流' },
    ]

    it('关键字为空时原样返回（不做任何过滤）', () => {
        expect(filterCandidates(rows, 1, '')).toHaveLength(3)
        expect(filterCandidates(rows, 1, '   ')).toHaveLength(3)
        expect(filterCandidates(rows, 1, undefined)).toHaveLength(3)
    })

    it('维度=1 按企业名称模糊匹配，且忽略大小写', () => {
        const got = filterCandidates(rows, 1, 'ACME')
        expect(got.map(r => r.companyId)).toEqual(['1001', '1003'])
    })

    it('维度=2 按企业ID匹配（输入中文名不应命中）', () => {
        expect(filterCandidates(rows, 2, '1002').map(r => r.companyId)).toEqual(['1002'])
        expect(filterCandidates(rows, 2, 'Acme')).toHaveLength(0)
    })

    it('关键字去掉首尾空白后再匹配', () => {
        expect(filterCandidates(rows, 1, '  鹤梦云  ').map(r => r.companyId)).toEqual(['1002'])
    })

    it('无命中返回空数组（表格走空态）', () => {
        expect(filterCandidates(rows, 1, '不存在的企业')).toEqual([])
    })
})

describe('addResultMessage（后端 { added, skipped } → 提示文案）', () => {
    it('全部新增：成功提示「已添加 N 个企业」', () => {
        expect(addResultMessage(2, 0)).toEqual({ type: 'success', text: '已添加 2 个企业' })
    })

    it('部分已在本规则：成功提示并说明跳过数量', () => {
        expect(addResultMessage(2, 1)).toEqual({
            type: 'success',
            text: '已添加 2 个企业，1 个已在本规则中已跳过',
        })
    })

    it('全部已在本规则（幂等重复提交）：中性提示而非成功', () => {
        expect(addResultMessage(0, 3)).toEqual({ type: 'info', text: '所选企业已在本规则中' })
    })

    it('两者皆为 0（异常兜底）：中性提示', () => {
        expect(addResultMessage(0, 0)).toEqual({ type: 'info', text: '没有需要添加的企业' })
    })

    it('后端未返回 data（旧版本后端/网关 `data` 被省略）：必须提示「添加成功」而非「没有需要添加的企业」', () => {
        // 旧版生成的 Handler 以 `JsonBaseResponseCtx(ctx, w, nil)` 返回，响应体只有 {"code":0,"msg":"ok"}。
        // 此时库里其实已写入成功，若提示「没有需要添加的企业」，用户会以为没生效而重复提交。
        expect(addResultMessage(undefined, undefined)).toEqual({ type: 'success', text: '添加成功' })
        expect(addResultMessage(null, null)).toEqual({ type: 'success', text: '添加成功' })
    })

    it('明细字段只回来一半（异常响应）：同样回落中性成功，不得出现 NaN 或误导文案', () => {
        expect(addResultMessage(2, undefined)).toEqual({ type: 'success', text: '添加成功' })
        expect(addResultMessage(undefined, 1)).toEqual({ type: 'success', text: '添加成功' })
    })
})
