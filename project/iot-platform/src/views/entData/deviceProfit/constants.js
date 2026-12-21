// 设备盈亏分析 - 常量
export const RANGE_OPTIONS = [
  { label: '近7天', value: 1 },
  { label: '近30天', value: 2 },
  { label: '本月', value: 3 },
  { label: '近3个月', value: 4 },
  { label: '近6个月', value: 5 },
  { label: '近一年', value: 6 },
]

export const RANK_COLORS = {
  1: '#FA8C16',
  2: '#8C8C8C',
  3: '#D46B08',
  4: '#1677FF',
  5: '#722ED1',
}

export const METRIC_TIPS = {
  avgDevCycleDays: '仅统计已完成发布审核的产品，逐产品计算「发布审核通过时间 − 产品创建时间」后取算术平均；未发布、审核中、发布失败不计入。单位天。',
  avgProduceCycleDays: '仅统计已完成的生产工单，逐工单计算「生产完成时间 − 工单创建时间」后取算术平均；生产中、已终止不计入。单位天。',
  totalGrantLicense: '平台累计发放的赠送授权数量，含测试授权与生产授权；不扣减已使用，不含采购授权。',
  totalPurchaseLicense: '企业累计采购成功的生产授权数量，不含赠送授权；平台直充增加、退款扣减。',
  totalPurchaseCost: '企业采购授权的累计金额，含采购订单金额与平台直充/退款净额，不含赠送授权金额。',
  totalProduceDevice: '生产工单生成且未回收的 License 去重数。',
  totalActiveDevice: '已激活上云的设备去重数，按激活状态（active_status=1）统计，累计口径不因离线扣减。',
  totalBindDevice: '用户已绑定的设备去重数，以绑定流水与设备首次绑定时间取并集计入，累计口径解绑不回退。',
  revenue: '设备在 App 侧购买增值服务的净营收「支付金额 − 退款金额」，不含赠送套餐订单，分 ¥ / $ 独立展示。',
  totalProfit: '全部产品盈亏之和 = Σ（¥营收 + $营收 × 汇率 − 时间成本 − License 成本）。',
}

export const MONTH_COLUMNS = Array.from({ length: 13 }, (_, i) => {
  const month = i + 1
  return {
    key: `m${month}`,
    title: month === 13 ? '12月+' : `${month}月`,
    tip: month === 13 ? '12个月后至今' : `激活后 ${month} 个月`,
    index: i,
  }
})
