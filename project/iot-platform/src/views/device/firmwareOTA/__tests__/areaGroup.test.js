import { describe, expect, it } from 'vitest'
import {
    buildSelectedRegionTree,
    calcRegionCheckState,
    collectCountryCodes,
    collectExpandableKeys,
    normalizeAreaTree,
    parseRegionCodes,
    resolveRegionCountryCodes,
    resolveSelectedCountryCodes,
} from '../areaGroup'

const tree = normalizeAreaTree([
    {
        code: '002',
        name: '非洲',
        childList: [
            { code: '017', name: '中非', childList: [{ code: 'CM', name: '喀麦隆' }] },
            {
                code: '014',
                name: '东非',
                childList: [
                    { code: 'KE', name: '肯尼亚' },
                    { code: 'TZ', name: '坦桑尼亚' },
                ],
            },
        ],
    },
    {
        code: '142',
        name: '亚洲',
        childList: [
            {
                code: '030',
                name: '东亚',
                childList: [
                    { code: 'CN', name: '中国' },
                    { code: 'JP', name: '日本' },
                ],
            },
        ],
    },
])

describe('normalizeAreaTree / collect', () => {
    it('归一化非法数据为空数组并补全 childList', () => {
        expect(normalizeAreaTree(null)).toEqual([])
        const result = normalizeAreaTree([
            { code: '030', name: '东亚', childList: [{ code: 'CN', name: '中国' }] },
        ])
        expect(result[0].childList[0]).toEqual({ code: 'CN', name: '中国', childList: [] })
    })

    it('收集全部叶子国家码并保持顺序，不包含分组码', () => {
        expect(collectCountryCodes(tree)).toEqual(['CM', 'KE', 'TZ', 'CN', 'JP'])
    })

    it('收集可展开的分组/次区域 code', () => {
        expect(collectExpandableKeys(tree)).toEqual(['002', '017', '014', '142', '030'])
    })
})

describe('resolveSelectedCountryCodes', () => {
    it('勾选叶子国家只返回该国', () => {
        expect(resolveSelectedCountryCodes(['CN'], tree)).toEqual(['CN'])
    })

    it('勾选次区域展开其下全部国家', () => {
        expect(resolveSelectedCountryCodes(['014'], tree)).toEqual(['KE', 'TZ'])
    })

    it('勾选大区展开其下全部次区域国家', () => {
        expect(resolveSelectedCountryCodes(['002'], tree)).toEqual(['CM', 'KE', 'TZ'])
    })

    it('多选国家/次区域/大区去重按树顺序输出', () => {
        expect(resolveSelectedCountryCodes(['030', 'CM', 'JP', '014'], tree)).toEqual(['CM', 'KE', 'TZ', 'CN', 'JP'])
    })

    it('空勾选返回空数组', () => {
        expect(resolveSelectedCountryCodes([], tree)).toEqual([])
        expect(resolveSelectedCountryCodes(null, tree)).toEqual([])
    })
})

describe('calcRegionCheckState', () => {
    it('部分国家选中：叶子 checked，次区域/大区 half', () => {
        const state = calcRegionCheckState(['CN'], tree)
        expect(state.checkedKeys).toEqual(['CN'])
        expect(state.halfCheckedKeys).toEqual(['030', '142'])
    })

    it('次区域全部选中：叶子+次区域进入 checked，大区仍 half（另一子区域未全选）', () => {
        const state = calcRegionCheckState(['KE', 'TZ'], tree)
        expect(state.checkedKeys).toEqual(['KE', 'TZ', '014'])
        expect(state.halfCheckedKeys).toEqual(['002'])
    })

    it('大区全部选中：叶子+次区域+大区全进入 checked，无 half', () => {
        const state = calcRegionCheckState(['CM', 'KE', 'TZ'], tree)
        expect(state.checkedKeys).toEqual(['CM', '017', 'KE', 'TZ', '014', '002'])
        expect(state.halfCheckedKeys).toEqual([])
    })

    it('未知国家码被忽略', () => {
        const state = calcRegionCheckState(['AQ', 'AP'], tree)
        expect(state.checkedKeys).toEqual([])
        expect(state.halfCheckedKeys).toEqual([])
    })
})

describe('parseRegionCodes', () => {
    it('解析后端 JSON 字符串（含对象元素）', () => {
        expect(parseRegionCodes('["CN","US"]')).toEqual(['CN', 'US'])
        expect(parseRegionCodes('[{"code":"CN"}]')).toEqual(['CN'])
    })

    it('已是数组也能解析并过滤脏值', () => {
        expect(parseRegionCodes([' CN ', '', null, { code: 'US' }])).toEqual([' CN ', 'US'])
    })

    it('空值/非法 JSON 返回空数组', () => {
        expect(parseRegionCodes('')).toEqual([])
        expect(parseRegionCodes('not-json')).toEqual([])
        expect(parseRegionCodes(null)).toEqual([])
    })
})

describe('resolveRegionCountryCodes', () => {
    it('有国家码时直接用国家码（忽略省份）', () => {
        expect(resolveRegionCountryCodes('["CN"]', '["110000"]')).toEqual(['CN'])
    })

    it('历史任务仅选国内省份时回显为 CN', () => {
        expect(resolveRegionCountryCodes('[]', '["110000","310000"]')).toEqual(['CN'])
        expect(resolveRegionCountryCodes('', '["110000"]')).toEqual(['CN'])
    })

    it('都没有时返回空数组', () => {
        expect(resolveRegionCountryCodes('', '')).toEqual([])
    })
})

describe('buildSelectedRegionTree', () => {
    it('只保留已选分支并生成只读树数据', () => {
        const result = buildSelectedRegionTree(['CN', 'JP', 'CM'], tree)
        expect(result).toEqual([
            {
                code: '002',
                name: '非洲',
                childList: [
                    {
                        code: '017',
                        name: '中非',
                        childList: [{ code: 'CM', name: '喀麦隆', childList: [] }],
                    },
                ],
            },
            {
                code: '142',
                name: '亚洲',
                childList: [
                    {
                        code: '030',
                        name: '东亚',
                        childList: [
                            { code: 'CN', name: '中国', childList: [] },
                            { code: 'JP', name: '日本', childList: [] },
                        ],
                    },
                ],
            },
        ])
    })

    it('未选区域返回空数组', () => {
        expect(buildSelectedRegionTree([], tree)).toEqual([])
    })

    it('树中不存在的国家码归入未分组节点', () => {
        expect(buildSelectedRegionTree(['CN', 'AQ'], tree)).toEqual([
            {
                code: '142',
                name: '亚洲',
                childList: [
                    {
                        code: '030',
                        name: '东亚',
                        childList: [{ code: 'CN', name: '中国', childList: [] }],
                    },
                ],
            },
            {
                code: '__ungrouped__',
                name: '未分组',
                childList: [{ code: 'AQ', name: 'AQ', childList: [] }],
            },
        ])
    })
})
