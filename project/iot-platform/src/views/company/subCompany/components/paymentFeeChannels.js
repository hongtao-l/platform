/**
 * 抽佣支付手续费纯函数。
 * 通道与默认费率来源于平台商户号（merchant_info.company_id=0），不再维护固定通道枚举。
 * feeRate 单位为百分比；fixedFeeCny / fixedFeeUsd 单位为分 / 美分。
 */

/** 是否已配置（比例或任一固定费非 0） */
export function isFeeConfigured(fee) {
  if (!fee) return false
  return Number(fee.feeRate || 0) !== 0
    || Number(fee.fixedFeeCny || 0) !== 0
    || Number(fee.fixedFeeUsd || 0) !== 0
}

function channelName(channelId, channelName) {
  return channelName || `支付通道(${channelId})`
}

/**
 * 合并已保存配置与平台商户号返回的可用通道。
 * - 没有已保存配置：使用平台商户号返回的通道和费率作为默认值；
 * - 已有保存配置：已保存值优先；平台商户号中未保存的通道补 0（未配置）；
 * - 已保存但平台商户号中不存在的通道也保留，避免历史配置丢失。
 */
export function mergeFeeRows(fees, availableChannels = []) {
  const savedMap = new Map()
  ;(fees || []).forEach((fee) => {
    if (fee && fee.channelId != null) savedMap.set(Number(fee.channelId), fee)
  })

  const availableMap = new Map()
  ;(availableChannels || []).forEach((fee) => {
    if (fee && fee.channelId != null) availableMap.set(Number(fee.channelId), fee)
  })

  const hasSaved = savedMap.size > 0
  const ids = new Set([...availableMap.keys(), ...savedMap.keys()])
  const rows = []
  ids.forEach((channelId) => {
    const saved = savedMap.get(channelId)
    const available = availableMap.get(channelId)
    const base = saved || available || {}
    rows.push({
      channelId,
      channelName: channelName(channelId, base.channelName || saved?.channelName || available?.channelName),
      feeRate: hasSaved ? Number(saved?.feeRate || 0) : Number(available?.feeRate || 0),
      fixedFeeCny: hasSaved ? Number(saved?.fixedFeeCny || 0) : Number(available?.fixedFeeCny || 0),
      fixedFeeUsd: hasSaved ? Number(saved?.fixedFeeUsd || 0) : Number(available?.fixedFeeUsd || 0),
    })
  })
  return rows.sort((a, b) => a.channelId - b.channelId)
}

/** 已配置通道数 */
export function countConfiguredFees(fees) {
  return (fees || []).filter(isFeeConfigured).length
}

/** 组装保存/回填 payload：仅保留已配置通道 */
export function buildFeePayload(rows) {
  return (rows || [])
    .filter(isFeeConfigured)
    .map((row) => ({
      channelId: row.channelId,
      channelName: row.channelName,
      feeRate: Number(row.feeRate || 0),
      fixedFeeCny: Math.round(Number(row.fixedFeeCny || 0)),
      fixedFeeUsd: Math.round(Number(row.fixedFeeUsd || 0)),
    }))
}

/** 单个通道费率展示：微信 0.38%+0.06CNY/0.05USD */
export function formatFeeText(fee) {
  if (!isFeeConfigured(fee)) return ''
  const parts = [`${Number(fee.feeRate || 0)}%`]
  const fixed = []
  if (Number(fee.fixedFeeCny || 0) !== 0) fixed.push(`${(Number(fee.fixedFeeCny) / 100).toFixed(2)}CNY`)
  if (Number(fee.fixedFeeUsd || 0) !== 0) fixed.push(`${(Number(fee.fixedFeeUsd) / 100).toFixed(2)}USD`)
  return `${fee.channelName || ''} ${parts.join('')}${fixed.length ? `+${fixed.join('/')}` : ''}`
}

/** 全部已配置通道展示（换行文本） */
export function formatFeeListText(fees) {
  return (fees || [])
    .filter(isFeeConfigured)
    .map(formatFeeText)
    .join('\n')
}
