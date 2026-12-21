import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 编译链上传选文件后的交互护栏：
 * 1) 保留先选文件暂存，不自动上传（multipartInit 依赖表单字段校验通过）；
 * 2) 提供「确认上传」+「重新选择」按钮；
 * 3) 弹窗底部主按钮文案为「保存」。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../../../../components/upload/uploadChunkFile.vue'), 'utf8')
const MODAL = readFileSync(resolve(HERE, '../toolchain/UploadToolchainModal.vue'), 'utf8')

describe('uploadChunkFile · 选文件后确认上传交互', () => {
    it('选中文件后展示「确认上传」与「重新选择」按钮，顺序为确认上传在前', () => {
        expect(SFC).toContain('确认上传')
        expect(SFC).toContain('重新选择')
        expect(SFC.indexOf('确认上传')).toBeLessThan(SFC.indexOf('重新选择'))
        expect(SFC).toContain('@click="handleConfirmUpload"')
    })

    it('提示文案改为点击「确认上传」，不再引导用户点「提交」', () => {
        expect(SFC).toContain('文件已选择，点击「确认上传」开始上传')
        expect(SFC).not.toContain('点击「提交」开始上传')
    })

    it('确认上传先调用 prepare 校验表单，校验失败直接返回不进入异常态', () => {
        const fn = SFC.match(/async function handleConfirmUpload\(\)[\s\S]*?\n\}/)
        expect(fn).not.toBeNull()
        expect(fn[0]).toContain('await props.prepare()')
        expect(fn[0]).toContain('await startUpload(currentFile.value)')
    })

    it('底部主按钮文案为「保存」，且点击仍触发上传提交', () => {
        expect(MODAL).toMatch(/<template #icon><CheckOutlined \/><\/template>保存\s*<\/a-button>/)
        expect(MODAL).not.toMatch(/<template #icon><CheckOutlined \/><\/template>提交\s*<\/a-button>/)
        expect(MODAL).toContain('await uploaderRef.value.submit()')
    })
})
