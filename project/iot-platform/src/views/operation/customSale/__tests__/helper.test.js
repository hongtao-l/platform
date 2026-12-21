import { describe, it, expect } from 'vitest'
import {
  platformLabel,
  regionLabel,
  buildCategoryTreeData,
  buildCategorySelectOptions,
  flattenTree,
  isInCategorySubtree,
  parseReleaseArea,
  fmtYuan,
  hasRegionalPricing,
  regionalSummary,
  platformCostText,
  priceRows,
} from '../helper.js'

describe('枚举文案', () => {
  it('系统平台映射', () => {
    expect(platformLabel(1)).toBe('iOS')
    expect(platformLabel(2)).toBe('Android')
    expect(platformLabel(8)).toBe('Android(HarmonyOS)')
  })

  it('未知枚举退化为「未知」', () => {
    expect(platformLabel(99)).toBe('未知')
    expect(regionLabel(undefined)).toBe('未知')
  })

  it('上架区域映射', () => {
    expect(regionLabel(1)).toBe('国内')
    expect(regionLabel(2)).toBe('海外')
  })
})

describe('buildCategoryTreeData', () => {
  const nodes = [
    { id: 1, name: '云存储', selfPackageCount: 3, level: 1, parentId: 0, children: [] },
    {
      id: 2,
      name: 'AI',
      selfPackageCount: 0,
      level: 1,
      parentId: 0,
      children: [{ id: 3, name: '语音', selfPackageCount: 2, level: 2, parentId: 2, children: [] }],
    },
  ]

  it('前置「所有分类」「未分类」两个固定节点并带数量', () => {
    const got = buildCategoryTreeData(nodes, { total: 5, uncategorized: 1 })
    expect(got[0].nodeType).toBe('all')
    expect(got[0].count).toBe(5)
    expect(got[1].nodeType).toBe('uncategorized')
    expect(got[1].count).toBe(1)
    expect(got).toHaveLength(4)
  })

  it('分类节点透传层级/编码/数量', () => {
    const got = buildCategoryTreeData(nodes, {})
    expect(got[2].nodeType).toBe('category')
    expect(got[2].level).toBe(1)
    // got[3] = AI（含子级 语音）
    expect(got[3].children[0].level).toBe(2)
    expect(got[3].children[0].name).toBe('语音')
  })
})

describe('buildCategorySelectOptions', () => {
  it('默认带「未分类」（value=0）', () => {
    const got = buildCategorySelectOptions([{ id: 1, name: '云存储', children: [] }])
    expect(got[0]).toEqual({ value: 0, title: '未分类' })
    expect(got[1].value).toBe(1)
  })

  it('叶子不保留空 children（避免 tree-select 假展开箭头）', () => {
    const got = buildCategorySelectOptions([{ id: 1, name: '云存储', children: [] }], false)
    expect(got[0].children).toBeUndefined()
  })

  it('含子级时保留 children', () => {
    const got = buildCategorySelectOptions(
      [{ id: 1, name: 'AI', children: [{ id: 2, name: '语音', children: [] }] }],
      false,
    )
    expect(got[0].children).toHaveLength(1)
    expect(got[0].children[0].title).toBe('语音')
  })
})

describe('flattenTree', () => {
  it('拍平含固定节点与子级的树', () => {
    const tree = buildCategoryTreeData(
      [{ id: 1, name: 'A', selfPackageCount: 0, level: 1, parentId: 0, children: [{ id: 2, name: 'A1', selfPackageCount: 0, level: 2, parentId: 1, children: [] }] }],
      { total: 0, uncategorized: 0 },
    )
    const flat = flattenTree(tree)
    expect(flat.map((n) => n.id)).toEqual(['all', 'uncategorized', 1, 2])
  })
})

describe('isInCategorySubtree（拖拽防环）', () => {
  const flat = flattenTree(
    buildCategoryTreeData(
      [
        {
          id: 1,
          name: 'A',
          selfPackageCount: 0,
          level: 1,
          parentId: 0,
          children: [
            {
              id: 2,
              name: 'A1',
              selfPackageCount: 0,
              level: 2,
              parentId: 1,
              children: [
                { id: 4, name: 'A1a', selfPackageCount: 0, level: 3, parentId: 2, children: [] },
              ],
            },
          ],
        },
        { id: 5, name: 'E', selfPackageCount: 0, level: 1, parentId: 0, children: [] },
      ],
      { total: 0, uncategorized: 0 },
    ),
  )

  it('自身算命中', () => {
    expect(isInCategorySubtree(flat, 2, 2)).toBe(true)
  })

  it('子孙命中', () => {
    expect(isInCategorySubtree(flat, 1, 4)).toBe(true)
  })

  it('无关节点不命中', () => {
    expect(isInCategorySubtree(flat, 2, 5)).toBe(false)
  })

  it('父级不命中（只拦自身与子孙）', () => {
    expect(isInCategorySubtree(flat, 4, 2)).toBe(false)
  })

  it('固定节点不命中', () => {
    expect(isInCategorySubtree(flat, 1, 'all')).toBe(false)
  })
})

describe('parseReleaseArea', () => {
  it('数组直接返回', () => {
    expect(parseReleaseArea([1, 2])).toEqual([1, 2])
  })

  it('JSON 字符串解析', () => {
    expect(parseReleaseArea('[1]')).toEqual([1])
  })

  it('脏值退化空数组', () => {
    expect(parseReleaseArea('not-json')).toEqual([])
    expect(parseReleaseArea(null)).toEqual([])
  })
})

describe('售价（订阅/非订阅分行）', () => {
  it('fmtYuan：>0 才返回两位小数', () => {
    expect(fmtYuan(1200)).toBe('12.00')
    expect(fmtYuan(0)).toBe('')
    expect(fmtYuan(undefined)).toBe('')
  })

  it('hasRegionalPricing：默认价或国家覆盖任一存在即为已配置', () => {
    expect(hasRegionalPricing(null)).toBe(false)
    expect(hasRegionalPricing({ defaultPriceUsd: 0, overrides: [] })).toBe(false)
    expect(hasRegionalPricing({ defaultPriceUsd: 100, overrides: [] })).toBe(true)
    expect(hasRegionalPricing({ defaultPriceUsd: 0, overrides: [{ countryCode: 'US', priceUsd: 200 }] })).toBe(true)
  })

  it('regionalSummary：默认价 + 覆盖国数量；未配置返回空串', () => {
    expect(regionalSummary({ defaultPriceUsd: 100, overrides: [{ countryCode: 'US' }] })).toBe('默认 $1.00 · 1 国覆盖')
    expect(regionalSummary({ defaultPriceUsd: 0, overrides: [] })).toBe('')
  })

  it('platformCostText：¥ / $；均为空返回 -', () => {
    expect(platformCostText({ platformCostCny: 100, platformCostUsd: 200 })).toBe('¥1.00 / $2.00')
    expect(platformCostText({ platformCostCny: 0, platformCostUsd: 0 })).toBe('-')
  })

  it('免费套餐只出一行', () => {
    expect(priceRows({ isFree: 1 })).toEqual([{ label: '', text: '免费套餐', tips: [] }])
  })

  it('订阅 + 非订阅 国内售价分两行', () => {
    const rows = priceRows({ isSubscription: 1, isNoSubscription: 1, salePriceCny: 1200, noSubscriptionPriceCny: 3400 })
    expect(rows).toEqual([
      { label: '订阅制', text: '¥12.00', tips: [] },
      { label: '非订阅', text: '¥34.00', tips: [] },
    ])
  })

  it('海外售价取区域定价摘要，未配置显示「未配置」', () => {
    const rows = priceRows(
      {
        isSubscription: 1,
        isNoSubscription: 1,
        regionalPricingSub: { defaultPriceUsd: 500, overrides: [{ countryCode: 'US', priceUsd: 600 }] },
        regionalPricingNonSub: { defaultPriceUsd: 0, overrides: [] },
      },
      { overseas: true },
    )
    expect(rows[0].text).toBe('默认 $5.00 · 1 国覆盖')
    expect(rows[0].tips).toEqual(['US · $6.00'])
    expect(rows[1].text).toBe('未配置')
  })

  it('既非免费也非订阅/非订阅时无行', () => {
    expect(priceRows({})).toEqual([])
  })
})
