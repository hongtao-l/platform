/**
 * 设备盈亏分析 - 页面数据缓存
 *
 * 口径：页面优先使用最近一次成功加载的数据；缓存有效期 1 小时，
 * 过期后仍先展示旧数据，再由页面后台重新拉取并覆盖。
 */

export const DEVICE_PROFIT_CACHE_TTL = 60 * 60 * 1000
const DEVICE_PROFIT_CACHE_PREFIX = 'deviceProfit:v1'

// overview 按企业隔离；trend 还需按时间范围隔离
export function buildDeviceProfitCacheKey(kind, companyId, rangeType) {
  const base = `${DEVICE_PROFIT_CACHE_PREFIX}:${kind}:${companyId}`
  return rangeType == null ? base : `${base}:${rangeType}`
}

function defaultStorage() {
  try {
    return globalThis.localStorage || null
  } catch {
    return null
  }
}

/**
 * 读取缓存
 * @returns {{ data: any, updatedAt: number, fresh: boolean } | null}
 *   fresh=false 表示已超过 TTL，调用方可先展示旧数据再后台刷新。
 */
export function readDeviceProfitCache(key, options = {}) {
  const { storage = defaultStorage(), now = Date.now(), ttl = DEVICE_PROFIT_CACHE_TTL } = options
  if (!storage || !key) return null
  try {
    const raw = storage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed.updatedAt !== 'number' || parsed.updatedAt <= 0 || !('data' in parsed)) {
      return null
    }
    return {
      data: parsed.data,
      updatedAt: parsed.updatedAt,
      fresh: now - parsed.updatedAt < ttl,
    }
  } catch {
    return null
  }
}

/**
 * 写入缓存
 * 存储不可用（隐私模式/容量超限）时只返回内存值，不阻断页面。
 * @returns {{ data: any, updatedAt: number }}
 */
export function writeDeviceProfitCache(key, data, options = {}) {
  const { storage = defaultStorage(), now = Date.now() } = options
  const payload = { updatedAt: now, data }
  if (!storage || !key) return payload
  try {
    storage.setItem(key, JSON.stringify(payload))
  } catch {
    // ignore storage errors
  }
  return payload
}
