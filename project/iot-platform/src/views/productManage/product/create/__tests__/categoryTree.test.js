import { describe, it, expect } from 'vitest'
import { buildCascaderOptions, buildIdPathMap, isLeafCategory } from '../categoryTree'

// 1(摄像机) → 2(IPC摄像机) → 3(球机)；4(NVR设备) 为另一棵顶级，且自身是叶子
const tree = [
  {
    id: 1, name: '摄像机', isLeaf: false, children: [
      {
        id: 2, name: 'IPC摄像机', isLeaf: false, children: [
          { id: 3, name: '球机', isLeaf: true, children: [] },
        ],
      },
    ],
  },
  { id: 4, name: 'NVR设备', isLeaf: true, children: [] },
]

describe('buildCascaderOptions', () => {
  // 关键护栏：父节点绝不能置 disabled。
  // antdv-next 的 @v-c/cascader 中 triggerOpenPath() 对 disabled 选项直接 return，
  // 置 disabled 会让父节点无法展开 → 用户永远下钻不到叶子，级联彻底不可用。
  // 「父节点不可选」由 `change-on-select` 不开启时的原生 isSelectable 保证。
  it('不得为任何节点设置 disabled（否则父节点无法展开）', () => {
    const opts = buildCascaderOptions(tree)
    expect(opts[0].disabled).toBeUndefined()
    expect(opts[0].children[0].disabled).toBeUndefined()
    expect(opts[0].children[0].children[0].disabled).toBeUndefined()
    expect(opts[1].disabled).toBeUndefined()
  })

  it('保留 id / name / isLeaf 与层级结构', () => {
    const opts = buildCascaderOptions(tree)
    expect(opts.map(o => o.id)).toEqual([1, 4])
    expect(opts[0].children.map(o => o.id)).toEqual([2])
    expect(opts[0].children[0].children.map(o => o.id)).toEqual([3])
    expect(opts[0].name).toBe('摄像机')
  })

  it('isLeaf：叶子为 true，父级为 false', () => {
    const opts = buildCascaderOptions(tree)
    expect(opts[0].isLeaf).toBe(false)                  // 摄像机
    expect(opts[0].children[0].isLeaf).toBe(false)      // IPC摄像机
    expect(opts[0].children[0].children[0].isLeaf).toBe(true) // 球机
    expect(opts[1].isLeaf).toBe(true)                   // NVR设备
  })

  it('叶子节点的 children 为空数组', () => {
    const opts = buildCascaderOptions(tree)
    expect(opts[0].children[0].children[0].children).toEqual([])
    expect(opts[1].children).toEqual([])
  })

  it('空树 / null 返回空数组', () => {
    expect(buildCascaderOptions([])).toEqual([])
    expect(buildCascaderOptions(null)).toEqual([])
    expect(buildCascaderOptions(undefined)).toEqual([])
  })
})

describe('buildIdPathMap', () => {
  it('记录从根到每个节点的完整 id 路径', () => {
    const map = buildIdPathMap(tree)
    expect(map.get(1)).toEqual([1])
    expect(map.get(2)).toEqual([1, 2])
    expect(map.get(3)).toEqual([1, 2, 3])
    expect(map.get(4)).toEqual([4])
  })

  it('覆盖所有节点', () => {
    expect(buildIdPathMap(tree).size).toBe(4)
  })

  it('空树返回空 Map', () => {
    expect(buildIdPathMap(null).size).toBe(0)
  })
})

describe('isLeafCategory', () => {
  it('叶子节点返回 true', () => {
    expect(isLeafCategory(tree, 3)).toBe(true)
    expect(isLeafCategory(tree, 4)).toBe(true)
  })

  it('非叶子节点返回 false', () => {
    expect(isLeafCategory(tree, 1)).toBe(false)
    expect(isLeafCategory(tree, 2)).toBe(false)
  })

  it('不存在的 id / 空值返回 false', () => {
    expect(isLeafCategory(tree, 999)).toBe(false)
    expect(isLeafCategory(tree, 0)).toBe(false)
    expect(isLeafCategory(tree, undefined)).toBe(false)
  })
})
