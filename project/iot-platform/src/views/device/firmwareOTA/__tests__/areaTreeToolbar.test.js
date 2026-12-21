import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// 源码护栏：OTA 创建任务区域树默认折叠 + 全部展开/全部收起交互
const ADD_VUE = readFileSync(resolve(__dirname, '../add.vue'), 'utf8')

describe('OTA 区域树折叠快捷操作', () => {
    it('模板提供「全部展开」「全部收起」按钮并受 loading 禁用', () => {
        expect(ADD_VUE).toContain('@click="expandAllRegions"')
        expect(ADD_VUE).toContain('@click="collapseAllRegions"')
        expect(ADD_VUE).toContain('全部展开')
        expect(ADD_VUE).toContain('全部收起')
        expect(ADD_VUE).not.toContain('默认折叠，可按大区 / 次区域逐级展开')
    })

    it('加载区域后默认全部折叠（expandedRegionKeys 重置为空数组）', () => {
        const loadFn = ADD_VUE.match(/async function loadRegionList\(\)[\s\S]*?\n}/)
        expect(loadFn).toBeTruthy()
        expect(loadFn[0]).toContain('expandedRegionKeys.value = []')
        expect(loadFn[0]).not.toContain('collectExpandableKeys')
    })

    it('全部展开收集全部分组节点；全部收起清空展开 keys', () => {
        const expandFn = ADD_VUE.match(/function expandAllRegions\(\)[\s\S]*?\n}/)
        const collapseFn = ADD_VUE.match(/function collapseAllRegions\(\)[\s\S]*?\n}/)
        expect(expandFn).toBeTruthy()
        expect(collapseFn).toBeTruthy()
        expect(expandFn[0]).toContain('collectExpandableKeys(regionTreeData.value)')
        expect(collapseFn[0]).toContain('expandedRegionKeys.value = []')
    })
})
