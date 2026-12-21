// 设备盈亏分析 - 计算与格式化纯函数
// 后端金额单位：人民币分 / 美元美分；本文件统一转为元展示。

export function toYuan(cents) {
  return (Number(cents) || 0) / 100
}

export function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100
}

function num(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export function calcProductProfit(product, { dayPrice, rate }) {
  const revenue = toYuan(product?.revenue?.amountCny) + toYuan(product?.revenue?.amountUsd) * rate
  const days = num(product?.devCycleDays) + num(product?.avgProduceCycleDays)
  const licenseCost = toYuan(product?.licenseCost)
  return round2(revenue - days * dayPrice - licenseCost)
}

export function calcBatchProfit(batch, { dayPrice, rate }) {
  const revenue = toYuan(batch?.revenue?.amountCny) + toYuan(batch?.revenue?.amountUsd) * rate
  const days = num(batch?.produceCycleDays) + num(batch?.salesCycleDays)
  const purchaseCost = toYuan(batch?.purchaseCost)
  return round2(revenue - days * dayPrice - purchaseCost)
}

export function calcRevenueCnyValue(revenue, rate) {
  return round2(toYuan(revenue?.amountCny) + toYuan(revenue?.amountUsd) * rate)
}

export function formatAmount(cents) {
  return toYuan(cents).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

export function formatCount(v) {
  return (Number(v) || 0).toLocaleString('zh-CN')
}

export function formatSignedProfit(yuan) {
  const v = round2(yuan)
  const sign = v >= 0 ? '+' : '-'
  return `${sign}${Math.abs(v).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

// 带币种符号的有符号金额，如 +¥12,345.67 / -¥8,000.00
export function formatSignedMoney(yuan) {
  const v = round2(yuan)
  const sign = v >= 0 ? '+' : '-'
  return `${sign}¥${Math.abs(v).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function profitClass(yuan) {
  return round2(yuan) < 0 ? 'is-loss' : 'is-profit'
}

export function formatDays(v) {
  if (v === null || v === undefined || v === '') return '-'
  const n = Number(v)
  if (!Number.isFinite(n)) return '-'
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}

export function formatMonthLabel(date) {
  if (!date) return ''
  if (date.length === 10) return date.slice(5)
  if (date.length === 7) return date.slice(2)
  return date
}
