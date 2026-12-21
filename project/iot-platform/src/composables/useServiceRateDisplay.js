/**
 * 服务分类比例多行展示逻辑
 *
 * 用于以下组件：
 * - DirectShareConfig.vue       (管理分润 直接分润表)
 * - ExistDistributionList.vue   (管理分润 已配置分润表)
 * - ChildBatchExpand.vue        (展开列表)
 * - autoComponent/DirectShareList.vue   (自动分润 直接分润)
 * - autoComponent/DistributionShareList.vue (自动分润 分销分润)
 *
 * @param {number} defaultRate - 默认分润比例
 * @param {Array<{catId: string, catName: string, rate?: number|null}>} serviceRates - 服务分类比例列表
 * @returns {{ displayLines: Array<{text: string, cls: string}>, showTooltip: boolean, tooltipLines: string[] }}
 */
export function useServiceRateDisplay(defaultRate, serviceRates) {
  if (!serviceRates?.length) {
    return {
      displayLines: [{ text: `默认 ${defaultRate}%`, cls: 'font-600 color-#409eff' }],
      showTooltip: false,
      tooltipLines: [],
    }
  }

  const lines = [
    { text: `默认 ${defaultRate}%`, cls: 'font-600 color-#409eff' },
  ]

  // ≤2 分类：逐条展示
  if (serviceRates.length <= 2) {
    for (const sr of serviceRates) {
      const rate = sr.rate != null ? sr.rate : defaultRate
      lines.push({
        text: `${sr.catName} ${rate}%`,
        cls: 'text-12 color-#999',
      })
    }
    return { displayLines: lines, showTooltip: false, tooltipLines: [] }
  }

  // >2 分类：汇总 + Tooltip
  lines.push({
    text: `${serviceRates.length} 个分类已单独配置`,
    cls: 'text-12 color-#999',
  })

  const tooltipLines = serviceRates.map(sr => {
    const rate = sr.rate != null ? sr.rate : defaultRate
    return `${sr.catName}: ${rate}%`
  })

  return { displayLines: lines, showTooltip: true, tooltipLines }
}
