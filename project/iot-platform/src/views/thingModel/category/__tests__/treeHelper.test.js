import { describe, it, expect } from 'vitest'
import { collectExpandableIds, stripEmptyChildren, toTreeSelectData, isLeafNode } from '../treeHelper'

// 1(摄像机) → 2(IPC摄像机) → 3(球机)；4(NVR设备) 为另一棵顶级，且自身是叶子
// 注意：后端返回的叶子节点 children 为 []（不是 undefined），这正是要处理的情形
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

// 扁平树：全部是顶级类目、都没有子节点（迁移不回填 parent_id 时线上就是这个形态）
const flatTree = [
  { id: 1, name: '摄像机', isLeaf: true, children: [] },
  { id: 2, name: 'NVR设备', isLeaf: true, children: [] },
]

describe('stripEmptyChildren', () => {
  // 核心护栏：@v-c/table 用 truthiness 判断是否渲染展开箭头
  //   useRowInfo.js:15-18  !!(childrenColumnName && record.children)
  //   → Body/BodyRow.js:23  expandable: hasNestChildren.value
  //   → utils/expandUtil.js:4-6  expandable 为假才渲染占位 span
  // 空数组是 truthy → 叶子会渲染一个「点了没反应」的展开箭头。
  // 所以叶子必须**没有 children 键**，而不是留一个 []。
  it('叶子节点不得保留 children 键（空数组是 truthy，会渲染假展开箭头）', () => {
    const out = stripEmptyChildren(tree)
    expect('children' in out[1]).toBe(false)                            // 4 NVR设备
    expect('children' in out[0].children[0].children[0]).toBe(false)    // 3 球机
  })

  it('扁平树（全部叶子）输出中不含任何 children 键', () => {
    const out = stripEmptyChildren(flatTree)
    expect(out).toHaveLength(2)
    expect(out.every((n) => !('children' in n))).toBe(true)
  })

  it('保留真实子节点与层级', () => {
    const out = stripEmptyChildren(tree)
    expect(out.map((n) => n.id)).toEqual([1, 4])
    expect(out[0].children.map((n) => n.id)).toEqual([2])
    expect(out[0].children[0].children.map((n) => n.id)).toEqual([3])
  })

  it('保留其余字段（isLeaf / 能力数等）', () => {
    const out = stripEmptyChildren([{ id: 1, name: 'A', isLeaf: true, standardCapCount: 9, children: [] }])
    expect(out[0]).toEqual({ id: 1, name: 'A', isLeaf: true, standardCapCount: 9 })
  })

  it('不修改入参对象', () => {
    const input = [{ id: 1, children: [] }]
    stripEmptyChildren(input)
    expect(input[0].children).toEqual([])
    expect('children' in input[0]).toBe(true)
  })

  it('空树 / null / undefined 返回空数组', () => {
    expect(stripEmptyChildren([])).toEqual([])
    expect(stripEmptyChildren(null)).toEqual([])
    expect(stripEmptyChildren(undefined)).toEqual([])
  })

  it('跳过空节点', () => {
    expect(stripEmptyChildren([null, { id: 9 }]).map((n) => n.id)).toEqual([9])
  })
})

describe('collectExpandableIds', () => {
  it('只收集「有子节点」的节点（叶子没有展开态）', () => {
    expect(collectExpandableIds(tree)).toEqual([1, 2])
  })

  it('children 为空数组不算可展开', () => {
    expect(collectExpandableIds([{ id: 1, children: [] }])).toEqual([])
  })

  it('扁平树返回空数组（此时不该显示「全部展开/收起」）', () => {
    expect(collectExpandableIds(flatTree)).toEqual([])
  })

  it('空树 / null / undefined 返回空数组', () => {
    expect(collectExpandableIds([])).toEqual([])
    expect(collectExpandableIds(null)).toEqual([])
    expect(collectExpandableIds(undefined)).toEqual([])
  })
})

describe('toTreeSelectData', () => {
  it('转换为 { value, title }，父节点带 children、叶子不带 children 键', () => {
    const out = toTreeSelectData(tree)
    expect(out[0].value).toBe(1)
    expect(out[0].title).toBe('摄像机')
    expect(out[0].children[0].value).toBe(2)
    expect(out[0].children[0].children[0]).toEqual({ value: 3, title: '球机' })
    expect('children' in out[0].children[0].children[0]).toBe(false)
    expect('children' in out[1]).toBe(false)
  })

  it('excludeId 剔除该节点及其整棵子树', () => {
    const out = toTreeSelectData(tree, 2)
    expect(out.map((n) => n.value)).toEqual([1, 4])
    expect('children' in out[0]).toBe(false)
  })

  it('excludeId 命中顶级节点时整棵树只剩其他顶级', () => {
    expect(toTreeSelectData(tree, 1).map((n) => n.value)).toEqual([4])
  })

  it('excludeId 为 0（新增场景）不剔除任何节点', () => {
    const collectValues = (list) => (list || []).flatMap((n) => [n.value, ...collectValues(n.children)])
    expect(collectValues(toTreeSelectData(tree, 0))).toEqual([1, 2, 3, 4])
  })

  it('空树 / null 返回空数组', () => {
    expect(toTreeSelectData([])).toEqual([])
    expect(toTreeSelectData(null)).toEqual([])
  })
})

describe('isLeafNode', () => {
  it('优先采用后端 isLeaf', () => {
    expect(isLeafNode({ id: 1, isLeaf: true, children: [{ id: 2 }] })).toBe(true)
    expect(isLeafNode({ id: 1, isLeaf: false, children: [] })).toBe(false)
  })

  it('isLeaf 缺失时按 children 推导', () => {
    expect(isLeafNode({ id: 1, children: [] })).toBe(true)
    expect(isLeafNode({ id: 1 })).toBe(true)
    expect(isLeafNode({ id: 1, children: [{ id: 2 }] })).toBe(false)
  })

  it('空节点返回 false', () => {
    expect(isLeafNode(null)).toBe(false)
    expect(isLeafNode(undefined)).toBe(false)
  })
})
