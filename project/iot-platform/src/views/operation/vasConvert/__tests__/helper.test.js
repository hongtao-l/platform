import { describe, it, expect } from 'vitest'
import {
  boundKey,
  compareNatural,
  mergeBoundProducts,
  excludeBoundProducts,
  filterBoundRows,
  buildProductPickerList,
  sortBoundRows,
  paginateList,
} from '../helper.js'

describe('boundKey', () => {
  it('以 企业ID + 产品ID 组成唯一键', () => {
    expect(boundKey('ENT_001', '200778')).toBe('ENT_001:200778')
  })

  it('字段缺失时以空串占位，不抛异常', () => {
    expect(boundKey(undefined, '200778')).toBe(':200778')
    expect(boundKey('ENT_001', null)).toBe('ENT_001:')
  })
})

describe('compareNatural', () => {
  it('纯数字按数值大小排序（9 < 120）', () => {
    expect(compareNatural('9', '120')).toBeLessThan(0)
    expect(compareNatural('120', '9')).toBeGreaterThan(0)
  })

  it('数字与字符串混合时按本地化字符串比较，不返回 NaN', () => {
    expect(Number.isNaN(compareNatural('ENT_002', 'ENT_010'))).toBe(false)
  })

  it('空值参与比较不抛异常', () => {
    expect(Number.isNaN(compareNatural(undefined, '1'))).toBe(false)
    expect(Number.isNaN(compareNatural('', ''))).toBe(false)
  })
})

describe('mergeBoundProducts', () => {
  it('新增产品追加到绑定列表并返回新增数', () => {
    const { list, added, duplicateCount } = mergeBoundProducts(
      [{ companyId: 'ENT_001', productId: '1' }],
      [
        { companyId: 'ENT_001', productId: '2' },
        { companyId: 'ENT_002', productId: '3' },
      ]
    )
    expect(list).toHaveLength(3)
    expect(added).toBe(2)
    expect(duplicateCount).toBe(0)
  })

  it('同一 企业+产品 重复时跳过并计数（不重复入列）', () => {
    const { list, added, duplicateCount } = mergeBoundProducts(
      [{ companyId: 'ENT_001', productId: '1' }],
      [
        { companyId: 'ENT_001', productId: '1' },
        { companyId: 'ENT_001', productId: '2' },
      ]
    )
    expect(list.map((p) => p.productId)).toEqual(['1', '2'])
    expect(added).toBe(1)
    expect(duplicateCount).toBe(1)
  })

  it('不同企业下的相同 productId 视为不同产品（均保留）', () => {
    const { list, added } = mergeBoundProducts(
      [{ companyId: 'ENT_001', productId: '1' }],
      [{ companyId: 'ENT_002', productId: '1' }]
    )
    expect(list).toHaveLength(2)
    expect(added).toBe(1)
  })

  it('入参中的残缺项（缺 companyId / productId）被忽略', () => {
    const { list, added } = mergeBoundProducts(
      [{ companyId: 'ENT_001', productId: '1' }, { companyId: 'ENT_002' }, null],
      [{ companyId: 'ENT_003', productId: '' }, null, undefined, { companyId: 'ENT_003', productId: '9' }]
    )
    expect(list).toEqual([
      { companyId: 'ENT_001', productId: '1' },
      { companyId: 'ENT_003', productId: '9' },
    ])
    expect(added).toBe(1)
  })

  it('归一化输出字段（仅保留 companyId / productId，不带展示字段）', () => {
    const { list } = mergeBoundProducts([], [
      { companyId: 'ENT_001', productId: '1', productName: '摄像机', companyName: '深圳智联' },
    ])
    expect(list[0]).toEqual({ companyId: 'ENT_001', productId: '1' })
  })

  it('空入参返回空列表', () => {
    expect(mergeBoundProducts().list).toEqual([])
    expect(mergeBoundProducts(undefined, undefined)).toMatchObject({ added: 0, duplicateCount: 0 })
  })
})

describe('excludeBoundProducts', () => {
  const products = [
    { companyId: 'ENT_001', productId: '1' },
    { companyId: 'ENT_001', productId: '2' },
    { companyId: 'ENT_002', productId: '3' },
  ]

  it('排除已绑定的 企业+产品 组合', () => {
    const result = excludeBoundProducts(products, [{ companyId: 'ENT_001', productId: '1' }])
    expect(result.map((p) => p.productId)).toEqual(['2', '3'])
  })

  it('不同企业下的相同 productId 不受影响', () => {
    const result = excludeBoundProducts(products, [{ companyId: 'ENT_002', productId: '1' }])
    expect(result).toHaveLength(3)
  })

  it('绑定列表为空时返回全部产品', () => {
    expect(excludeBoundProducts(products, [])).toHaveLength(3)
  })

  it('全部已绑定时返回空列表', () => {
    expect(excludeBoundProducts(products, products)).toEqual([])
  })

  it('入参异常时降级为空数组，不抛异常', () => {
    expect(excludeBoundProducts(null, null)).toEqual([])
    expect(excludeBoundProducts(products, null)).toHaveLength(3)
  })
})

describe('filterBoundRows', () => {
  const rows = [
    { key: 'ENT_001:200778', productId: '200778', productName: '户外防水摄像机', companyId: 'ENT_001', companyName: '深圳智联科技有限公司' },
    { key: 'ENT_002:412038', productId: '412038', productName: '智能插座Pro', companyId: 'ENT_002', companyName: '北京安视智能科技' },
    { key: 'ENT_003:523149', productId: '523149', productName: '云台摄像机旗舰版', companyId: 'ENT_003', companyName: '上海物联网科技集团' },
  ]

  it('模式 1：按产品名称模糊匹配（忽略大小写）', () => {
    expect(filterBoundRows(rows, '1', '摄像机').map((r) => r.productId)).toEqual(['200778', '523149'])
    expect(filterBoundRows(rows, '1', 'pro').map((r) => r.productId)).toEqual(['412038'])
  })

  it('模式 1：不匹配产品ID（模式语义互斥）', () => {
    expect(filterBoundRows(rows, '1', '412038')).toEqual([])
  })

  it('模式 2：按产品ID 模糊匹配，支持带 PID_ 前缀输入', () => {
    expect(filterBoundRows(rows, '2', '4120').map((r) => r.productId)).toEqual(['412038'])
    expect(filterBoundRows(rows, '2', 'PID_412038').map((r) => r.productId)).toEqual(['412038'])
    expect(filterBoundRows(rows, '2', 'pid_412038').map((r) => r.productId)).toEqual(['412038'])
  })

  it('空搜索词返回全部（含前后空格）', () => {
    expect(filterBoundRows(rows, '1', '')).toHaveLength(3)
    expect(filterBoundRows(rows, '1', '   ')).toHaveLength(3)
    expect(filterBoundRows(rows, '1', undefined)).toHaveLength(3)
  })

  it('无匹配时返回空列表', () => {
    expect(filterBoundRows(rows, '1', '不存在的产品')).toEqual([])
  })
})

describe('buildProductPickerList（弹窗「选择产品」候选集：排除已绑定 → 关键字过滤）', () => {
  const products = [
    { companyId: 'ENT_001', productId: '200778', productName: '户外防水摄像机' },
    { companyId: 'ENT_001', productId: '200779', productName: '4K超清摄像机' },
    { companyId: 'ENT_001', productId: '200780', productName: '智能插座Pro' },
    { companyId: 'ENT_001', productId: '200781', productName: '云台摄像机旗舰版' },
  ]

  it('关键字为空时等价于「仅排除已绑定」', () => {
    const bound = [{ companyId: 'ENT_001', productId: '200779' }]
    expect(buildProductPickerList(products, bound, '1', '')).toEqual(
      excludeBoundProducts(products, bound)
    )
    expect(buildProductPickerList(products, bound, '1', '').map((p) => p.productId)).toEqual([
      '200778',
      '200780',
      '200781',
    ])
  })

  it('排除先于搜索：已绑定产品即使命中关键字也不出现在候选集', () => {
    // 「摄像机」命中 3 条，其中 200779 已绑定 → 候选集只剩 200778 / 200781
    const bound = [{ companyId: 'ENT_001', productId: '200779' }]
    expect(
      buildProductPickerList(products, bound, '1', '摄像机').map((p) => p.productId)
    ).toEqual(['200778', '200781'])
  })

  it('模式 2：按产品ID 模糊过滤（支持 PID_ 前缀、忽略大小写）', () => {
    expect(
      buildProductPickerList(products, [], '2', '2007').map((p) => p.productId)
    ).toEqual(['200778', '200779', '200780', '200781'])
    expect(
      buildProductPickerList(products, [], '2', 'PID_200780').map((p) => p.productId)
    ).toEqual(['200780'])
    expect(
      buildProductPickerList(products, [], '2', 'pid_200780').map((p) => p.productId)
    ).toEqual(['200780'])
  })

  it('模式互斥：模式 1 不匹配产品ID，模式 2 不匹配产品名称', () => {
    expect(buildProductPickerList(products, [], '1', '200780')).toEqual([])
    expect(buildProductPickerList(products, [], '2', '智能插座')).toEqual([])
  })

  it('无匹配时返回空列表（弹窗空态「未找到匹配的产品」）', () => {
    expect(buildProductPickerList(products, [], '1', '不存在的产品')).toEqual([])
  })

  it('与 paginateList 串联：分页 total 取过滤后条数（不是企业全量）', () => {
    // 4 条里「摄像机」命中 3 条，pageSize=2 → 2 页，total=3
    const filtered = buildProductPickerList(products, [], '1', '摄像机')
    const pageInfo = paginateList(filtered, 1, 2)
    expect(pageInfo.total).toBe(3)
    expect(pageInfo.totalPage).toBe(2)
    expect(pageInfo.rows.map((p) => p.productId)).toEqual(['200778', '200779'])
  })

  it('入参异常时降级为空数组，不抛异常', () => {
    expect(buildProductPickerList()).toEqual([])
    expect(buildProductPickerList(null, null, '1', '摄像机')).toEqual([])
    expect(buildProductPickerList(products, null, '1', '摄像机')).toHaveLength(3)
  })
})

describe('sortBoundRows', () => {
  const rows = [
    { productId: '523149', productName: '云台摄像机旗舰版', companyId: 'ENT_003', companyName: '上海物联网科技集团' },
    { productId: '412038', productName: '智能插座Pro', companyId: 'ENT_002', companyName: '北京安视智能科技' },
    { productId: '200779', productName: '4K超清摄像机', companyId: 'ENT_001', companyName: '深圳智联科技有限公司' },
    { productId: '200778', productName: '户外防水摄像机', companyId: 'ENT_001', companyName: '深圳智联科技有限公司' },
    { productId: '306891', productName: '智能门铃', companyId: 'ENT_002', companyName: '北京安视智能科技' },
  ]

  it('按企业名称（中文拼音序）分组排序，企业内按产品ID 自然序', () => {
    // 北京(bei) < 上海(shang) < 深圳(shen)：与 UI 稿表格顺序一致
    expect(sortBoundRows(rows).map((r) => `${r.companyId}:${r.productId}`)).toEqual([
      'ENT_002:306891',
      'ENT_002:412038',
      'ENT_003:523149',
      'ENT_001:200778',
      'ENT_001:200779',
    ])
  })

  it('同一企业的产品在结果中连续成组（无交错）', () => {
    const companyIds = sortBoundRows(rows).map((r) => r.companyId)
    const grouped = companyIds.filter((id, i) => i === 0 || companyIds[i - 1] !== id)
    // 每个企业只出现一个连续分组
    expect(grouped).toEqual([...new Set(companyIds)])
    expect(grouped).toHaveLength(new Set(companyIds).size)
  })

  it('企业名称相同（不同企业ID）时按企业ID 再分组', () => {
    const sameName = [
      { productId: '2', companyId: 'ENT_010', companyName: '同名企业' },
      { productId: '1', companyId: 'ENT_002', companyName: '同名企业' },
    ]
    expect(sortBoundRows(sameName).map((r) => r.companyId)).toEqual(['ENT_002', 'ENT_010'])
  })

  it('产品ID 为纯数字时按数值排序（9 < 120，而非字符串序）', () => {
    const rows = [
      { productId: '120', companyId: 'ENT_001', companyName: 'A公司' },
      { productId: '9', companyId: 'ENT_001', companyName: 'A公司' },
    ]
    expect(sortBoundRows(rows).map((r) => r.productId)).toEqual(['9', '120'])
  })

  it('不修改原数组（返回新数组）', () => {
    const rows = [
      { productId: '2', companyName: 'B' },
      { productId: '1', companyName: 'A' },
    ]
    const sorted = sortBoundRows(rows)
    expect(rows.map((r) => r.productId)).toEqual(['2', '1'])
    expect(sorted.map((r) => r.productId)).toEqual(['1', '2'])
  })

  it('字段缺失时不抛异常', () => {
    expect(() => sortBoundRows([{ productId: '1' }, null])).not.toThrow()
  })
})

describe('paginateList', () => {
  const list = Array.from({ length: 15 }, (_, i) => ({ productId: String(i + 1) }))

  it('pageSize = 8：共 15 条时分 2 页，第 2 页 7 条（与 UI 稿一致）', () => {
    const page1 = paginateList(list, 1, 8)
    expect(page1.rows).toHaveLength(8)
    expect(page1.totalPage).toBe(2)
    expect(page1.currentPage).toBe(1)

    const page2 = paginateList(list, 2, 8)
    expect(page2.rows).toHaveLength(7)
    expect(page2.rows[0].productId).toBe('9')
    expect(page2.currentPage).toBe(2)
  })

  it('pageSize = 6：共 10 条时分 2 页', () => {
    const ten = list.slice(0, 10)
    expect(paginateList(ten, 1, 6).rows).toHaveLength(6)
    expect(paginateList(ten, 1, 6).totalPage).toBe(2)
    expect(paginateList(ten, 2, 6).rows).toHaveLength(4)
  })

  it('页码越界自动回落到末页（删除后不停留在空白页）', () => {
    const result = paginateList(list.slice(0, 3), 5, 8)
    expect(result.currentPage).toBe(1)
    expect(result.rows).toHaveLength(3)
  })

  it('空列表返回 1 页且无数据', () => {
    const result = paginateList([], 1, 8)
    expect(result).toMatchObject({ total: 0, currentPage: 1, totalPage: 1 })
    expect(result.rows).toEqual([])
  })

  it('非法页码 / pageSize 时使用安全默认值', () => {
    expect(paginateList(list, 0, 8).currentPage).toBe(1)
    expect(paginateList(list, 1, 0).rows).toHaveLength(10)
  })
})
