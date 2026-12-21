import { describe, it, expect } from 'vitest'
import { serializeQueryParams } from '../queryParams.js'

describe('serializeQueryParams', () => {
  it('数组参数展开为重复 key', () => {
    expect(serializeQueryParams({ tradeSubType: ['2602', '2601'] })).toBe(
      'tradeSubType=2602&tradeSubType=2601'
    )
  })

  it('复现线上报错的入参：不再输出逗号分隔单值', () => {
    const query = serializeQueryParams({
      type: [2],
      tradeType: [26],
      tradeSubType: ['2602', '2601'],
      page: 1,
      pageSize: 10,
      orderBy: 'created_at',
      orderType: 'desc',
    })
    expect(query).toBe(
      'type=2&tradeType=26&tradeSubType=2602&tradeSubType=2601&page=1&pageSize=10&orderBy=created_at&orderType=desc'
    )
    expect(query).not.toContain('2602,2601')
  })

  it('单个元素数组只落一个 key', () => {
    expect(serializeQueryParams({ type: [2] })).toBe('type=2')
  })

  it('数字型数组元素按原值拼接', () => {
    expect(serializeQueryParams({ tradeSubType: [2602, 2601] })).toBe(
      'tradeSubType=2602&tradeSubType=2601'
    )
  })

  it('空数组不落 URL', () => {
    expect(serializeQueryParams({ tradeSubType: [], serialNumber: 'SN001' })).toBe(
      'serialNumber=SN001'
    )
  })

  it('全部为空数组时返回空字符串', () => {
    expect(serializeQueryParams({ type: [], tradeType: [], tradeSubType: [] })).toBe('')
  })

  it('跳过 undefined / null / 空字符串元素', () => {
    expect(
      serializeQueryParams({ tradeSubType: ['2602', undefined, null, '', '2601'] })
    ).toBe('tradeSubType=2602&tradeSubType=2601')
  })

  it('保留 0 与 false（不误判为无效值）', () => {
    expect(serializeQueryParams({ a: [0], b: [false] })).toBe('a=0&b=false')
  })

  it('无数组参数时原样返回对象（不改变既有行为）', () => {
    const params = { page: 1, pageSize: 10, serialNumber: 'SN001' }
    expect(serializeQueryParams(params)).toBe(params)
  })

  it('空对象原样返回', () => {
    const params = {}
    expect(serializeQueryParams(params)).toBe(params)
  })

  it('非对象入参安全返回（undefined / 字符串）', () => {
    expect(serializeQueryParams(undefined)).toBeUndefined()
    expect(serializeQueryParams(null)).toBeNull()
    expect(serializeQueryParams('a=1&b=2')).toBe('a=1&b=2')
  })
})
