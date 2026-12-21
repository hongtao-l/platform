import { describe, it, expect } from 'vitest'
import {
    EMPTY_ALIAS_PLACEHOLDER,
    displayAlias,
    displayCompanyId,
    displayCompanyName,
} from './companyDisplay.js'

/**
 * 「关联企业」抽屉展示口径（技术方案 v39 §4.4.1 / 页面设计 v35）
 *
 * 本模块的三条口径出错都是**静默**的：
 *  - 别名空串直接渲染 → 表格一片留白，看不出「没设别名」还是「渲染失败」；
 *  - 企业名称空串直接渲染 → 这一行看起来只有一串 ID、没有企业；
 *  - 企业ID 次行不渲染 → 按 ID 精确搜索出的行**无法核对**是不是这家企业（搜索失去可验证性）。
 */
describe('displayAlias（企业别名列）', () => {
    it('有别名时原样返回', () => {
        expect(displayAlias({ aliasName: '华南区总代' })).toBe('华南区总代')
    })

    it('未设置别名（后端返回空串）显示占位符「—」而非空白', () => {
        expect(displayAlias({ aliasName: '' })).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(EMPTY_ALIAS_PLACEHOLDER).toBe('—')
    })

    it('纯空白别名视为未设置', () => {
        expect(displayAlias({ aliasName: '   ' })).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayAlias({ aliasName: '\t\n' })).toBe(EMPTY_ALIAS_PLACEHOLDER)
    })

    it('字段缺失 / null / 记录为空时均为占位符（不渲染 undefined）', () => {
        expect(displayAlias({})).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayAlias({ aliasName: null })).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayAlias({ aliasName: undefined })).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayAlias(null)).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayAlias(undefined)).toBe(EMPTY_ALIAS_PLACEHOLDER)
    })

    it('去掉首尾空白后返回', () => {
        expect(displayAlias({ aliasName: '  华东代理  ' })).toBe('华东代理')
    })

    it('别名不是字符串时兜底为字符串（防接口返回数字导致表格渲染异常）', () => {
        expect(displayAlias({ aliasName: 123 })).toBe('123')
    })
})

describe('displayCompanyName（企业名称列 · 主行）', () => {
    it('有名称时原样返回', () => {
        expect(displayCompanyName({ companyName: '深圳市甲科技有限公司' })).toBe('深圳市甲科技有限公司')
    })

    it('名称为空时兜底占位符（避免出现「只有ID没有企业」的行）', () => {
        expect(displayCompanyName({ companyName: '' })).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayCompanyName({})).toBe(EMPTY_ALIAS_PLACEHOLDER)
        expect(displayCompanyName(null)).toBe(EMPTY_ALIAS_PLACEHOLDER)
    })
})

describe('displayCompanyId（企业名称列 · 次行，v35 由独立列移入）', () => {
    it('有 ID 时原样返回（供次行渲染）', () => {
        expect(displayCompanyId({ companyId: 'CMP_A' })).toBe('CMP_A')
    })

    it('**必须返回 ID**：按企业ID 精确搜索出的行靠次行 ID 才能核对（不得为空）', () => {
        // 这条断言是本模块存在的核心理由：ID 从独立列移到名称列下方后，
        // 若展示口径把 ID 丢了，搜索结果就失去了可验证性（用户搜 CMP_A 却看不到 CMP_A）。
        expect(displayCompanyId({ companyId: 'CMP_A', companyName: '深圳市甲科技有限公司' })).toBe('CMP_A')
    })

    it('无 ID 返回空串（调用方据此 v-if 跳过整个次行，不渲染空 div）', () => {
        expect(displayCompanyId({})).toBe('')
        expect(displayCompanyId({ companyId: '' })).toBe('')
        expect(displayCompanyId({ companyId: null })).toBe('')
        expect(displayCompanyId(null)).toBe('')
    })

    it('纯空白 ID 视为无值', () => {
        expect(displayCompanyId({ companyId: '   ' })).toBe('')
    })

    it('数字型 ID 转字符串', () => {
        expect(displayCompanyId({ companyId: 1001 })).toBe('1001')
    })

    it('去掉首尾空白后返回', () => {
        expect(displayCompanyId({ companyId: ' CMP_A ' })).toBe('CMP_A')
    })
})
