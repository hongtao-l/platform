import { describe, expect, it } from 'vitest'
import {
  DEVICE_PROFIT_CACHE_TTL,
  buildDeviceProfitCacheKey,
  readDeviceProfitCache,
  writeDeviceProfitCache,
} from '../utils/dataCache.js'

function memoryStorage() {
  const map = new Map()
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  }
}

describe('设备盈亏分析 - 页面数据缓存', () => {
  it('缓存键按数据类型、企业、时间范围隔离', () => {
    expect(buildDeviceProfitCacheKey('overview', 'C1')).toBe('deviceProfit:v1:overview:C1')
    expect(buildDeviceProfitCacheKey('trend', 'C1', 1)).toBe('deviceProfit:v1:trend:C1:1')
    expect(buildDeviceProfitCacheKey('trend', 'C1', 2)).not.toBe(
      buildDeviceProfitCacheKey('trend', 'C1', 1),
    )
    expect(buildDeviceProfitCacheKey('overview', 'C1')).not.toBe(
      buildDeviceProfitCacheKey('overview', 'C2'),
    )
  })

  it('写入后 1 小时内读取为新鲜数据', () => {
    const storage = memoryStorage()
    const key = buildDeviceProfitCacheKey('overview', 'C1')
    const data = { metrics: { totalProduceDevice: 1 }, products: [] }

    const saved = writeDeviceProfitCache(key, data, { storage, now: 1000 })
    expect(saved).toEqual({ updatedAt: 1000, data })

    const cached = readDeviceProfitCache(key, {
      storage,
      now: 1000 + DEVICE_PROFIT_CACHE_TTL - 1,
    })
    expect(cached).toEqual({ data, updatedAt: 1000, fresh: true })
  })

  it('超过 1 小时返回 fresh=false，但仍带出旧数据供先展示', () => {
    const storage = memoryStorage()
    const key = buildDeviceProfitCacheKey('trend', 'C1', 1)
    const data = { deviceTrend: [], revenueTrend: [] }
    writeDeviceProfitCache(key, data, { storage, now: 1000 })

    const cached = readDeviceProfitCache(key, {
      storage,
      now: 1000 + DEVICE_PROFIT_CACHE_TTL,
    })
    expect(cached).toEqual({ data, updatedAt: 1000, fresh: false })
  })

  it('缺失、非法 JSON、结构不完整时返回 null', () => {
    const storage = memoryStorage()
    const key = buildDeviceProfitCacheKey('overview', 'C1')

    expect(readDeviceProfitCache(key, { storage })).toBeNull()

    storage.setItem(key, '{oops')
    expect(readDeviceProfitCache(key, { storage })).toBeNull()

    storage.setItem(key, JSON.stringify({ updatedAt: 1000 }))
    expect(readDeviceProfitCache(key, { storage })).toBeNull()

    storage.setItem(key, JSON.stringify({ data: {}, updatedAt: 0 }))
    expect(readDeviceProfitCache(key, { storage })).toBeNull()
  })

  it('存储不可用时读写均不抛错', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied')
      },
      setItem: () => {
        throw new Error('quota')
      },
    }
    const key = buildDeviceProfitCacheKey('overview', 'C1')

    expect(readDeviceProfitCache(key, { storage: broken })).toBeNull()
    expect(() => writeDeviceProfitCache(key, { a: 1 }, { storage: broken })).not.toThrow()
    expect(writeDeviceProfitCache(key, { a: 1 }, { storage: broken })).toEqual({
      data: { a: 1 },
      updatedAt: expect.any(Number),
    })
    expect(readDeviceProfitCache(key, { storage: null })).toBeNull()
    expect(writeDeviceProfitCache('', { a: 1 }, { storage: memoryStorage() })).toEqual({
      data: { a: 1 },
      updatedAt: expect.any(Number),
    })
  })
})
