import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 编译链上传弹窗：删除「企业名称」表单字段，vendor 由后端取所属企业唯一识别码（company_code）生成。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const MODAL = readFileSync(resolve(HERE, '../toolchain/UploadToolchainModal.vue'), 'utf8')
const LIST = readFileSync(resolve(HERE, '../toolchain/index.vue'), 'utf8')

describe('UploadToolchainModal · 企业名称取企业唯一识别码', () => {
    it('表单不再展示「企业名称」字段，也不再收集/提交 vendor', () => {
        expect(MODAL).not.toContain('label="企业名称"')
        expect(MODAL).not.toMatch(/\bvendor\b/)
        expect(MODAL).not.toContain('请输入企业名称')
    })

    it('表单仍保留所属企业、编译链名称、压缩包与备注字段', () => {
        expect(MODAL).toContain('label="所属企业"')
        expect(MODAL).toContain('label="编译链名称"')
        expect(MODAL).toContain('label="编译链压缩包"')
        expect(MODAL).toContain('label="备注"')
    })

    it('prepareInit 仅回传 companyId/name/remark', () => {
        const fn = MODAL.match(/async function prepareInit\(\)[\s\S]*?\n\}/)
        expect(fn).not.toBeNull()
        expect(fn[0]).toContain('companyId:')
        expect(fn[0]).toContain('name: form.name')
        expect(fn[0]).toContain('remark: form.remark')
        expect(fn[0]).not.toContain('vendor')
    })

    it('编译链列表不展示「企业名称」列（vendor 逻辑保留在后端）', () => {
        expect(LIST).not.toContain("title: '企业名称'")
        expect(LIST).not.toContain("key === 'vendor'")
        expect(LIST).not.toContain('record.vendor')
    })
})
