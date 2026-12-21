import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// 源码护栏：OTA 查看区域弹窗必须为只读文本展示，不能出现勾选框与取消/确定按钮
const DIALOG_VUE = readFileSync(resolve(__dirname, '../components/OtaDetailDialogs.vue'), 'utf8')

describe('OTA 查看区域弹窗只读展示', () => {
    const modal = DIALOG_VUE.match(/<a-modal v-model:open="showRegionDialog"[\s\S]*?<\/a-modal>/)
    expect(modal).toBeTruthy()

    it('弹窗树为只读：无 checkable / checked-keys，禁止选中', () => {
        expect(modal[0]).toContain('<a-tree')
        expect(modal[0]).toContain(':selectable="false"')
        expect(modal[0]).not.toContain('checkable')
        expect(modal[0]).not.toContain('checked-keys')
    })

    it('弹窗不展示底部取消/确定按钮（footer=null）', () => {
        expect(modal[0]).toContain(':footer="null"')
        expect(modal[0]).not.toContain('取消')
        expect(modal[0]).not.toContain('确定')
    })

    it('弹窗以可展开折叠的只读树展示已选区域', () => {
        expect(modal[0]).toContain('selected-region-tree-box')
        expect(modal[0]).toContain('selectedRegionTreeData')
        expect(modal[0]).toContain(':expanded-keys="selectedRegionExpandedKeys"')
        expect(DIALOG_VUE).toContain('buildSelectedRegionTree')
    })
})
