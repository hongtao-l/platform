import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 编译链上传取消后缀校验护栏
 *
 * 组件没有可导出的纯校验函数，沿用仓库源码扫描手法：
 * 断言 accept / 后缀预校验 / 格式提示均已移除，且保留 2GB 大小上限校验。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../../../../components/upload/uploadChunkFile.vue'), 'utf8')
const CONSTANTS = readFileSync(resolve(HERE, '../constants.js'), 'utf8')
const MODAL = readFileSync(resolve(HERE, '../toolchain/UploadToolchainModal.vue'), 'utf8')

describe('uploadChunkFile · 编译链上传不校验后缀', () => {
    it('模板不再透传 accept，文件选择器不限制类型', () => {
        expect(SFC).not.toContain(':accept=')
        expect(MODAL).not.toMatch(/<uploadChunkFile[^>]*\baccept=/)
    })

    it('组件不再声明 accept prop，预校验不再按后缀匹配', () => {
        expect(SFC).not.toMatch(/\baccept\s*:/)
        expect(SFC).not.toContain('endsWith(s)')
        expect(SFC).not.toContain('仅支持')
    })

    it('提示文案不再列出文件格式，仅保留最大 2GB', () => {
        expect(SFC).not.toContain('.tar')
        expect(SFC).not.toContain('.tar.gz')
        expect(SFC).toContain("hint: { type: String, default: '最大 2GB' }")
    })

    it('仍保留文件大小上限校验', () => {
        expect(SFC).toContain('file.size > props.maxSize')
        expect(SFC).toContain('文件大小不能超过 2GB')
    })

    it('constants 不再导出后缀白名单', () => {
        expect(CONSTANTS).not.toContain('TOOLCHAIN_ACCEPT')
    })
})
