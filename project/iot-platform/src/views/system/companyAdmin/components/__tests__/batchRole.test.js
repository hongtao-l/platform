import { describe, it, expect } from 'vitest'
import { buildBatchRolePayload, isSameAccountType, normalizeAccountType } from '../batchRole.js'

// 批量修改角色的账号类型约束与请求体构建护栏。
//
// 需求：只能批量操作相同账号类型的账号。该约束若失效，会把平台定义角色与
// 企业内角色混在同一批账号上，后端会整体拒绝，用户看到的是「保存失败」而非
// 「选择不合法」，故在前端把判定固化为纯函数并锁死。

describe('normalizeAccountType', () => {
    it('缺失时兜底为企业内部(2)', () => {
        expect(normalizeAccountType(undefined)).toBe(2)
        expect(normalizeAccountType(null)).toBe(2)
    })

    it('字符串数字也归一化为数字', () => {
        expect(normalizeAccountType('1')).toBe(1)
        expect(normalizeAccountType(2)).toBe(2)
    })
})

describe('isSameAccountType', () => {
    it('尚未选择基准类型时，任何账号都可勾选', () => {
        expect(isSameAccountType(null, { accountType: 1 })).toBe(true)
        expect(isSameAccountType(undefined, { accountType: 2 })).toBe(true)
    })

    it('已选平台内置时，企业内部账号不可勾选', () => {
        expect(isSameAccountType(1, { accountType: 1 })).toBe(true)
        expect(isSameAccountType(1, { accountType: 2 })).toBe(false)
    })

    it('已选企业内部时，平台内置账号不可勾选', () => {
        expect(isSameAccountType(2, { accountType: 1 })).toBe(false)
        expect(isSameAccountType(2, { accountType: 2 })).toBe(true)
    })

    it('账号 accountType 缺失按企业内部处理', () => {
        expect(isSameAccountType(2, {})).toBe(true)
        expect(isSameAccountType(1, {})).toBe(false)
    })
})

describe('buildBatchRolePayload', () => {
    it('提取账号 ID 并对角色 ID 去重', () => {
        expect(
            buildBatchRolePayload(
                [{ id: 11 }, { id: 12 }],
                [3, 3, 4]
            )
        ).toEqual({ ids: [11, 12], roleIds: [3, 4] })
    })

    it('过滤空账号/空角色，避免把 undefined 提交到后端', () => {
        expect(buildBatchRolePayload([{ id: 11 }, {}, null], [3, undefined, null])).toEqual({
            ids: [11],
            roleIds: [3],
        })
    })

    it('空入参返回空数组而非 undefined', () => {
        expect(buildBatchRolePayload(undefined, undefined)).toEqual({ ids: [], roleIds: [] })
    })
})
