import { describe, it, expect } from 'vitest'
import { buildConfigListParams } from './configSearch.js'

/**
 * 收费配置列表「按关联企业检索」纯函数（技术方案 v38 §4.3.1.1 / 页面设计 v34）
 *
 * 「空值不传参」这条口径出错是**静默**的，不会有任何报错或视觉异常：
 * 空值照样传参 → 请求里多出 `companyName=`，后端走「无条件」分支，页面看起来正常，
 * 但排查线上问题时会被误读成「用户在搜空字符串」。
 *
 * 注：原「首个关联企业名」展示口径（`pickConfigCompanyName`）及其用例已随列表该列移除而删除（v40）。
 */
describe('buildConfigListParams（搜索条件 → 请求参数）', () => {
    it('空值/纯空白不传该参数（不传 ≠ 传空串）', () => {
        const params = buildConfigListParams({
            page: 1,
            pageSize: 20,
            companyName: '',
            companyId: '',
        })
        expect(params).toEqual({ page: 1, pageSize: 20 })
        expect('companyName' in params).toBe(false)
        expect('companyId' in params).toBe(false)
    })

    it('纯空白同样不传（避免 `%   %` 这类无意义 LIKE）', () => {
        const params = buildConfigListParams({ page: 2, pageSize: 50, companyName: '   ', companyId: '\t' })
        expect(params).toEqual({ page: 2, pageSize: 50 })
    })

    it('null / undefined 不传，不产出 "null" / "undefined" 字面量', () => {
        const params = buildConfigListParams({ page: 1, pageSize: 20, companyName: null, companyId: undefined })
        expect(params).toEqual({ page: 1, pageSize: 20 })
    })

    it('有值时去掉首尾空白后传参', () => {
        const params = buildConfigListParams({
            page: 1,
            pageSize: 20,
            companyName: '  深圳  ',
            companyId: ' CMP_A ',
        })
        expect(params.companyName).toBe('深圳')
        expect(params.companyId).toBe('CMP_A')
    })

    it('企业ID 不做大小写归一化（后端是精确匹配，擅自小写会查不到）', () => {
        const params = buildConfigListParams({ page: 1, pageSize: 20, companyId: 'CMP_A' })
        expect(params.companyId).toBe('CMP_A')
    })

    it('数字型企业ID 转字符串（与后端 string 入参一致）', () => {
        const params = buildConfigListParams({ page: 1, pageSize: 20, companyId: 1001 })
        expect(params.companyId).toBe('1001')
    })

    it('两个条件可同时传（后端按 AND 语义筛）', () => {
        const params = buildConfigListParams({
            page: 1,
            pageSize: 20,
            companyName: '科技',
            companyId: 'CMP_A',
        })
        expect(params).toEqual({ page: 1, pageSize: 20, companyName: '科技', companyId: 'CMP_A' })
    })

    it('保留既有「规则名称」筛选，且同样遵守空不传', () => {
        expect(buildConfigListParams({ page: 1, pageSize: 20, name: '海外' }).name).toBe('海外')
        expect('name' in buildConfigListParams({ page: 1, pageSize: 20, name: '' })).toBe(false)
    })

    it('page / pageSize 一律原样传（含 1 / 20 与更大页码）', () => {
        expect(buildConfigListParams({ page: 5, pageSize: 100 })).toEqual({ page: 5, pageSize: 100 })
    })

    it('无入参（兜底）不抛错', () => {
        expect(buildConfigListParams()).toEqual({ page: undefined, pageSize: undefined })
    })
})
