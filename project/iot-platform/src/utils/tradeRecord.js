/**
 * 收支明细「交易原价」历史数据展示规则。
 *
 * 背景：`trade_original_amount` 于 2026-10-01 之后才开始写入，
 * 此前的历史流水该字段恒为 0（未记录），直接展示会得到 ±0.00，易被误读。
 * 规则：交易原价为 0 且收支时间早于 2026-10-01 00:00:00(UTC+8) 时展示 "-"。
 *
 * 边界与迁移 058 的 `created_at >= '2026-10-01 00:00:00'`（库本地时间，UTC+8）保持一致。
 */
export const TRADE_ORIGINAL_AMOUNT_LEGACY_CUTOFF =
  Date.UTC(2026, 9, 1) / 1000 - 8 * 60 * 60

/**
 * 是否为「交易原价未记录」的历史流水。
 * @param {{ tradeOriginalAmount?: number|string|null, createdAt?: number|string|null }} record
 * @returns {boolean}
 */
export function isLegacyTradeOriginalAmount(record) {
  if (!record) return false
  const originalAmount = Number(record.tradeOriginalAmount ?? 0)
  const createdAt = Number(record.createdAt)
  return originalAmount === 0 && createdAt > 0 && createdAt < TRADE_ORIGINAL_AMOUNT_LEGACY_CUTOFF
}
