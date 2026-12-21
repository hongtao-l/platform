import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 企业别名展示范围护栏：
 * - 认证审核弹窗不再展示/校验企业别名；
 * - 企业详情页仍可展示并编辑企业别名（保持现状）；
 * - 平台创建企业维持原来的非必填行为。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const AUDIT_DIALOG = readFileSync(resolve(HERE, '../../../../components/EnterpriseInfo/CertificationDialog.vue'), 'utf8')
const SUB_ADD = readFileSync(resolve(HERE, '../add.vue'), 'utf8')
const LIST_ADD = readFileSync(resolve(HERE, '../../companyList/add.vue'), 'utf8')
const EDIT_INFO = readFileSync(resolve(HERE, '../components/editInfo.vue'), 'utf8')

describe('企业别名展示范围', () => {
    it('认证审核弹窗不再展示企业别名字段，也不校验/提交 aliasName', () => {
        expect(AUDIT_DIALOG).not.toContain('企业别名')
        expect(AUDIT_DIALOG).not.toContain('aliasName')
    })

    it('企业详情编辑仍保留企业别名输入并可修改（非必填）', () => {
        expect(EDIT_INFO).toContain('label="企业别名"')
        expect(EDIT_INFO).toContain('name="aliasName"')
        expect(EDIT_INFO).toContain('v-model:value="form.aliasName"')
        expect(EDIT_INFO).not.toMatch(/aliasName:\s*\[\s*\{\s*required:\s*true/)
    })

    it('平台创建企业（subCompany）企业别名维持非必填', () => {
        expect(SUB_ADD).toContain('label="企业别名"')
        expect(SUB_ADD).not.toMatch(/aliasName:\s*\[\s*\{\s*required:\s*true/)
        expect(SUB_ADD).toContain('非必填')
    })

    it('平台创建企业（companyList）不展示/提交企业别名', () => {
        expect(LIST_ADD).not.toContain('企业别名')
        expect(LIST_ADD).not.toContain('aliasName')
    })
})
