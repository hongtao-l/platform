import { describe, it, expect } from 'vitest'
import {
  buildColumns,
  sumLeafWidth,
  testTimesText,
  passTimesText,
  failTimesText,
} from '../helper.js'

// 子列标题平铺，便于断言顺序与数量
function leafTitles(cols) {
  return (cols || []).flatMap((c) => (c.children?.length ? leafTitles(c.children) : [c.title]))
}

function groupOf(cols, key) {
  return cols.find((c) => c.key === key)
}

describe('buildColumns', () => {
  it('列顺序为 产测账号 → 日期 → 烧号（按台）→ 测试（按设备去重）→ 操作', () => {
    const cols = buildColumns(false)
    expect(cols.map((c) => c.title)).toEqual([
      '产测账号',
      '日期',
      '烧号（按台）',
      '测试（按设备去重）',
      '操作',
    ])
  })

  it('烧号组含 2 个子列：烧号成功数 / 烧号失败数', () => {
    const burn = groupOf(buildColumns(false), 'burnGroup')
    expect(burn.children.map((c) => c.title)).toEqual(['烧号成功数', '烧号失败数'])
  })

  it('测试组含 4 个子列且顺序为 测试设备数 → 通过设备数 → 失败设备数 → 设备通过率', () => {
    const test = groupOf(buildColumns(false), 'testGroup')
    expect(test.children.map((c) => c.title)).toEqual([
      '测试设备数',
      '通过设备数',
      '失败设备数',
      '设备通过率',
    ])
  })

  it('纯数据列必须有 dataIndex（无 bodyCell 分支，缺了会静默空白）', () => {
    const test = groupOf(buildColumns(false), 'testGroup')
    const passRate = test.children.find((c) => c.key === 'devicePassRate')
    expect(passRate.dataIndex).toBe('devicePassRate')

    const burn = groupOf(buildColumns(false), 'burnGroup')
    expect(burn.children.every((c) => !!c.dataIndex)).toBe(true)
  })

  it('分组父列不设 width（宽度只落在叶子列，否则 scroll.x 会重复计算）', () => {
    const cols = buildColumns(true)
    for (const group of cols.filter((c) => c.children?.length)) {
      expect(group.width).toBeUndefined()
    }
  })

  it('平台角色多一列所属企业，企业角色没有；操作列恒为最后一列且右侧吸边', () => {
    const platform = buildColumns(true)
    const company = buildColumns(false)

    expect(platform.some((c) => c.key === 'company')).toBe(true)
    expect(company.some((c) => c.key === 'company')).toBe(false)

    for (const cols of [platform, company]) {
      const last = cols[cols.length - 1]
      expect(last.key).toBe('action')
      expect(last.fixed).toBe('right')
    }
  })

  it('叶子列覆盖完整：平台 10 列 / 企业 9 列，且无重复标题', () => {
    const platformLeaves = leafTitles(buildColumns(true))
    const companyLeaves = leafTitles(buildColumns(false))

    expect(platformLeaves).toEqual([
      '产测账号',
      '日期',
      '烧号成功数',
      '烧号失败数',
      '测试设备数',
      '通过设备数',
      '失败设备数',
      '设备通过率',
      '所属企业',
      '操作',
    ])
    expect(companyLeaves).toHaveLength(9)
    expect(new Set(platformLeaves).size).toBe(platformLeaves.length)
  })
})

describe('sumLeafWidth', () => {
  // 手工算出期望值：160 + 120 + (110 + 110) + (120 + 120 + 120 + 110) + 180 + 110
  const expected = 160 + 120 + 220 + 470 + 180 + 110

  it('递归累加叶子列宽，分组父列不参与', () => {
    expect(sumLeafWidth(buildColumns(true))).toBe(expected)
  })

  it('与「直接按顶层 reduce」结果不同，证明父列宽度没有被丢掉', () => {
    const cols = buildColumns(true)
    const naive = cols.reduce((sum, c) => sum + (c.width || 0), 0)
    // 顶层只有 产测账号/日期/所属企业/操作 有 width，两个分组列宽度必须靠递归补回
    expect(naive).toBeLessThan(expected)
    expect(sumLeafWidth(cols) - naive).toBe(220 + 470)
  })

  it('空列 / 无 width 列 / 嵌套 children 均安全', () => {
    expect(sumLeafWidth(undefined)).toBe(0)
    expect(sumLeafWidth([])).toBe(0)
    expect(sumLeafWidth([{ key: 'a' }, { children: [{ key: 'b', width: 50 }] }])).toBe(50)
  })
})

describe('次数次行文案', () => {
  it('按 共 N 次测试/通过/失败 输出，与后端字段一一对应', () => {
    expect(testTimesText(3)).toBe('共 3 次测试')
    expect(passTimesText(2)).toBe('共 2 次通过')
    expect(failTimesText(1)).toBe('共 1 次失败')
  })

  it('字段缺失/为 0 时显示 0，不出现 undefined/null', () => {
    expect(testTimesText(0)).toBe('共 0 次测试')
    expect(testTimesText(undefined)).toBe('共 0 次测试')
    expect(passTimesText(null)).toBe('共 0 次通过')
    expect(failTimesText()).toBe('共 0 次失败')
  })
})
