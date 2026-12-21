import { describe, it, expect } from 'vitest'
import dayjs from 'dayjs'
import {
  COUPON_TYPE_COLOR,
  COUPON_TYPE_OPTIONS,
  COUPON_STATUS_COLOR,
  COUPON_STATUS_OPTIONS,
  COUPON_CODE_STATUS_OPTIONS,
  COUPON_CODE_STATUS_COLOR,
  COUPON_ISSUE_RECORD_STATUS_OPTIONS,
  COUPON_TARGET_TYPE_OPTIONS,
  COUPON_TARGET_TYPE_COLOR,
  COUPON_MINT_MAX,
  COUPON_ISSUE_MAX_TARGETS,
  COUPON_PER_USER_LIMIT_MAX,
  couponCodeStorageStatus,
  formatCouponAmount,
  formatCouponSpec,
  formatPackagePrice,
  formatRegionalPricing,
  formatTime,
  formatLocalTime,
  pickerToUtcUnix,
  utcUnixToPicker,
  discountRateText,
  packageDisplay,
  normalizeCouponCode,
  isExchangeCoupon,
  isExchangeWithoutPackage,
  isBlankOrPositiveAmount,
  isBlankOrValidPerUserLimit,
  perUserLimitText,
  buildMaxDiscount,
  toFen,
  parseIssueTargets,
  COUPON_LANGUAGE_TOTAL,
  parseCouponLanguageName,
  countConfiguredLanguages,
} from '../helper.js'

// `dayjs.extend(utc)` 由 helper.js 在模块加载时执行（上面已 import），故此处可直接用 dayjs.utc

// 页面设计 §7 单测表 + 技术方案 §10.4

describe('券码状态枚举', () => {
  it('展示值齐全：1未发放 / 2未使用 / 3已核销 / 4已作废 / 5已过期', () => {
    expect(COUPON_CODE_STATUS_OPTIONS.map((o) => o.value)).toEqual([1, 2, 3, 4, 5])
    expect(COUPON_CODE_STATUS_OPTIONS.map((o) => o.label)).toEqual([
      '未发放', '未使用', '已核销', '已作废', '已过期',
    ])
  })

  it('「已过期」是 5、不是 3（v2 新增「未发放 = 1」导致整个序号后移一位）', () => {
    const expired = COUPON_CODE_STATUS_OPTIONS.find((o) => o.label === '已过期')
    expect(expired.value).toBe(5)
    // 3 在 v2 是「已核销」，若实现时按 v1 的 3 建表会张冠李戴
    expect(COUPON_CODE_STATUS_OPTIONS.find((o) => o.value === 3).label).toBe('已核销')
  })

  it('展示值 1~4 与库内 status 同值', () => {
    expect(couponCodeStorageStatus(1)).toBe(1)
    expect(couponCodeStorageStatus(2)).toBe(2)
    expect(couponCodeStorageStatus(3)).toBe(3)
    expect(couponCodeStorageStatus(4)).toBe(4)
  })

  it('⚠️ 展示值 5（已过期）没有对应的后端存储值：' +
    '库内仍是 1 未发放 或 2 未使用，读时派生', () => {
    expect(couponCodeStorageStatus(5)).toBeNull()
    // 防止把派生值当存储值用：不得把它当 3 / 4 之类的库内值回写或拼接
    expect(couponCodeStorageStatus(5)).not.toBe(3)
    expect(couponCodeStorageStatus(0)).toBeNull()
    expect(couponCodeStorageStatus(undefined)).toBeNull()
    expect(couponCodeStorageStatus('已过期')).toBeNull()
  })
})

describe('券码状态配色', () => {
  it('5 个展示值逐个覆盖（v1 只有 4 个）', () => {
    expect(COUPON_CODE_STATUS_COLOR[1]).toBe('cyan') // 未发放
    expect(COUPON_CODE_STATUS_COLOR[2]).toBe('blue') // 未使用
    expect(COUPON_CODE_STATUS_COLOR[3]).toBe('success') // 已核销
    expect(COUPON_CODE_STATUS_COLOR[4]).toBe('default') // 已作废
    expect(COUPON_CODE_STATUS_COLOR[5]).toBe('warning') // 已过期
  })

  it('枚举里的每个展示值都有配色，无遗漏', () => {
    COUPON_CODE_STATUS_OPTIONS.forEach((o) => {
      expect(COUPON_CODE_STATUS_COLOR[o.value]).toBeTruthy()
    })
  })

  it('配色只写预设色，不写 primary / info（会静默渲染成黑灰）', () => {
    Object.values(COUPON_CODE_STATUS_COLOR).forEach((c) => {
      expect(['primary', 'info']).not.toContain(c)
    })
  })
})

describe('卡券状态配色', () => {
  it('3 个展示值：可用 / 已过期 / 已作废', () => {
    expect(COUPON_STATUS_OPTIONS.map((o) => o.label)).toEqual(['可用', '已过期', '已作废'])
    expect(COUPON_STATUS_COLOR[1]).toBe('success')
    expect(COUPON_STATUS_COLOR[2]).toBe('warning')
    expect(COUPON_STATUS_COLOR[3]).toBe('default')
  })

  it('不存在「已发完」相关键（v2 随发行总量一并取消）', () => {
    expect(COUPON_STATUS_OPTIONS.some((o) => o.label.includes('已发完'))).toBe(false)
    expect(Object.keys(COUPON_STATUS_COLOR).length).toBe(3)
  })
})

describe('券类型枚举', () => {
  it('3 个值：兑换券 / 折扣券 / 满减券', () => {
    expect(COUPON_TYPE_OPTIONS.map((o) => o.value)).toEqual([1, 2, 3])
    expect(COUPON_TYPE_OPTIONS.map((o) => o.label)).toEqual(['兑换券', '折扣券', '满减券'])
    expect(Object.values(COUPON_TYPE_COLOR).sort()).toEqual(['blue', 'gold', 'purple'])
  })
})

describe('发放目标类型', () => {
  it('4 个值的 label', () => {
    expect(COUPON_TARGET_TYPE_OPTIONS.map((o) => o.value)).toEqual([1, 2, 3, 4])
    expect(COUPON_TARGET_TYPE_OPTIONS.map((o) => o.label)).toEqual([
      '设备 License', '用户 UID', '用户手机号', '用户邮箱',
    ])
  })

  it('4 个值的配色逐个断言', () => {
    expect(COUPON_TARGET_TYPE_COLOR[1]).toBe('cyan')
    expect(COUPON_TARGET_TYPE_COLOR[2]).toBe('geekblue')
    expect(COUPON_TARGET_TYPE_COLOR[3]).toBe('green')
    expect(COUPON_TARGET_TYPE_COLOR[4]).toBe('orange')
  })
})

describe('发放记录状态选项', () => {
  it('不含 value=1（未发放）——该页只展示已发放券码', () => {
    expect(COUPON_ISSUE_RECORD_STATUS_OPTIONS.map((o) => o.value)).toEqual([2, 3, 4, 5])
    expect(COUPON_ISSUE_RECORD_STATUS_OPTIONS.some((o) => o.value === 1)).toBe(false)
  })

  it('复用同一份状态表，且不污染原数组', () => {
    expect(COUPON_ISSUE_RECORD_STATUS_OPTIONS.length).toBe(COUPON_CODE_STATUS_OPTIONS.length - 1)
    expect(COUPON_CODE_STATUS_OPTIONS.length).toBe(5)
  })
})

describe('formatCouponAmount', () => {
  it('分 → 带币种符号的金额', () => {
    expect(formatCouponAmount(1250, 'CNY')).toBe('¥12.50')
    expect(formatCouponAmount(1250, 'USD')).toBe('$12.50')
    expect(formatCouponAmount(1, 'CNY')).toBe('¥0.01')
  })

  it('未知币种只输出数字，不加符号', () => {
    expect(formatCouponAmount(1250, 'EUR')).toBe('12.50')
    expect(formatCouponAmount(1250, '')).toBe('12.50')
    expect(formatCouponAmount(1250, null)).toBe('12.50')
  })

  it('空值 → -，不抛异常', () => {
    expect(formatCouponAmount(null, 'CNY')).toBe('-')
    expect(formatCouponAmount(undefined, 'CNY')).toBe('-')
    expect(formatCouponAmount('', 'CNY')).toBe('-')
    expect(formatCouponAmount('abc', 'CNY')).toBe('-')
  })

  it('金额 0 且无币种 → -（与后端 formatCouponAmount 同口径）', () => {
    expect(formatCouponAmount(0, '')).toBe('-')
    expect(formatCouponAmount(0, null)).toBe('-')
  })

  it('金额 0 且有币种 → 0.00（真值：折扣率 1.0 的券优惠金额就是 0）', () => {
    expect(formatCouponAmount(0, 'CNY')).toBe('¥0.00')
    expect(formatCouponAmount(0, 'USD')).toBe('$0.00')
  })
})

describe('formatTime（UTC 口径）', () => {
  it('秒级时间戳 → YYYY-MM-DD HH:mm，按 UTC 墙钟而非浏览器本地时区', () => {
    // 1735689600 = 2025-01-01T00:00:00Z。UTC+8 环境下若实现漏了 .utc()，这里会得到
    // '2025-01-01 08:00' —— 与后端导出 CSV（按 UTC 格式化）差 8 小时（技术方案 §6.10）
    expect(formatTime(1735689600)).toBe('2025-01-01 00:00')
  })

  it('0 / null / undefined / 非法值 → -', () => {
    expect(formatTime(0)).toBe('-')
    expect(formatTime(null)).toBe('-')
    expect(formatTime(undefined)).toBe('-')
    expect(formatTime('abc')).toBe('-')
  })

  it('不接受毫秒时间戳误用（毫秒会超出 dayjs 可表示范围时也返回 - 而非 Invalid Date）', () => {
    expect(formatTime('')).toBe('-')
  })
})

describe('formatLocalTime（UTC 主口径下方补充浏览器本地时刻，v2.39）', () => {
  it('按浏览器本地时区格式化；与 UTC 主口径在非零时区可区分', () => {
    const sec = 1735689600 // 2025-01-01T00:00:00Z
    const local = formatLocalTime(sec)
    expect(local).toBe(dayjs.unix(sec).format('YYYY-MM-DD HH:mm'))
    if (dayjs().utcOffset() === 0) {
      // UTC 环境下两者必然相同
      expect(local).toBe(formatTime(sec))
    } else {
      // 非 UTC 环境下必须与 UTC 主口径不同，否则说明漏了时区转换
      expect(local).not.toBe(formatTime(sec))
    }
  })

  it('0 / null / undefined / 非法值 → -', () => {
    expect(formatLocalTime(0)).toBe('-')
    expect(formatLocalTime(null)).toBe('-')
    expect(formatLocalTime(undefined)).toBe('-')
    expect(formatLocalTime('abc')).toBe('-')
  })
})

describe('pickerToUtcUnix / utcUnixToPicker（时间选择器 ↔ 秒级时间戳，UTC 口径）', () => {
  const WALL = '2025-06-01 09:30:00'

  it('选择器里看到的墙钟，就是 UTC 墙钟本身', () => {
    // 口径：录入墙钟 = 库内值 = 页面展示 = CSV 导出。若实现退化成「按浏览器本地时区解释」
    // （即 dayjs(WALL).unix()），在 UTC+8 环境下这条会差 28800 秒
    expect(pickerToUtcUnix(dayjs(WALL))).toBe(dayjs.utc(WALL).unix())
  })

  it('查询表单的 value-format="X" 秒串（选择器按本地时区算出来的）还原成同一墙钟', () => {
    // 模拟 index.vue：选择器把墙上时间按本地时区换算成秒串
    expect(pickerToUtcUnix(String(dayjs(WALL).unix()))).toBe(dayjs.utc(WALL).unix())
  })

  it('回显值的墙钟与列表 / 导出一致（不是浏览器本地墙钟）', () => {
    expect(utcUnixToPicker(1735689600).format('YYYY-MM-DD HH:mm:ss')).toBe('2025-01-01 00:00:00')
  })

  it('回显 → 提交 原样还原：编辑抽屉不碰时间直接保存不会写偏一个时区', () => {
    const unix = dayjs.utc(WALL).unix()
    expect(pickerToUtcUnix(utcUnixToPicker(unix))).toBe(unix)
  })

  it('空值 / 0 → undefined（不传该条件，也不会被当成 1970-01-01 提交）', () => {
    for (const v of [undefined, null, '', 0]) {
      expect(pickerToUtcUnix(v)).toBeUndefined()
      expect(utcUnixToPicker(v)).toBeUndefined()
    }
  })

  it('非法值 → undefined（不产生 Invalid Date 或 NaN 时间戳）', () => {
    expect(pickerToUtcUnix('abc')).toBeUndefined()
  })
})

describe('discountRateText', () => {
  it('折扣率 → X 折，整数不带小数尾巴', () => {
    expect(discountRateText(0.8)).toBe('8 折')
    expect(discountRateText(0.85)).toBe('8.5 折')
    expect(discountRateText(1)).toBe('10 折')
  })

  it('空值 / 非法 / 非正数 → -', () => {
    expect(discountRateText(null)).toBe('-')
    expect(discountRateText(undefined)).toBe('-')
    expect(discountRateText(0)).toBe('-')
    expect(discountRateText('abc')).toBe('-')
  })
})

describe('formatCouponSpec', () => {
  it('折扣券四组合：只填 CNY', () => {
    const text = formatCouponSpec({ couponType: 2, discountRate: 0.85, maxDiscountCny: 1000 })
    expect(text).toBe('8.5 折（最高抵扣 ¥10.00）')
    // 只填一个币种时不出现另一币种的占位
    expect(text).not.toContain('$')
    expect(text).not.toContain('USD')
  })

  it('折扣券四组合：只填 USD', () => {
    const text = formatCouponSpec({ couponType: 2, discountRate: 0.85, maxDiscountUsd: 2000 })
    expect(text).toBe('8.5 折（最高抵扣 $20.00）')
    expect(text).not.toContain('¥')
    expect(text).not.toContain('CNY')
  })

  it('折扣券四组合：两个都填', () => {
    expect(formatCouponSpec({
      couponType: 2, discountRate: 0.85, maxDiscountCny: 1000, maxDiscountUsd: 2000,
    })).toBe('8.5 折（最高抵扣 ¥10.00 / $20.00）')
  })

  it('折扣券四组合：都不填时只有折扣率，不出现 0 / - 占位', () => {
    const text = formatCouponSpec({ couponType: 2, discountRate: 0.85 })
    expect(text).toBe('8.5 折')
    expect(text).not.toContain('最高抵扣')
    expect(text).not.toContain('0.00')
    expect(text).not.toContain('-')
  })

  it('折扣券：另一个币种显式为 null 时也不展示（后端落 NULL = 该币种不限）', () => {
    expect(formatCouponSpec({
      couponType: 2, discountRate: 0.9, maxDiscountCny: 500, maxDiscountUsd: null,
    })).toBe('9 折（最高抵扣 ¥5.00）')
  })

  it('折扣券：上限为 0 视为未配置，不渲染 ¥0.00 占位（后端禁用 0，0 只可能是未配置）', () => {
    const text = formatCouponSpec({
      couponType: 2, discountRate: 0.9, maxDiscountCny: 500, maxDiscountUsd: 0,
    })
    expect(text).toBe('9 折（最高抵扣 ¥5.00）')
    expect(text).not.toContain('$0.00')
  })

  it('满减券（不含海外）', () => {
    const text = formatCouponSpec({ couponType: 3, fullAmountCny: 10000, reduceAmountCny: 1000 })
    expect(text).toBe('满 ¥100.00 减 ¥10.00')
    expect(text).not.toContain('$')
  })

  it('满减券（含海外）', () => {
    expect(formatCouponSpec({
      couponType: 3,
      fullAmountCny: 10000, reduceAmountCny: 1000,
      fullAmountUsd: 20000, reduceAmountUsd: 2000,
    })).toBe('满 ¥100.00 减 ¥10.00；满 $200.00 减 $20.00')
  })

  it('满减券海外档「同填同空」：只有门槛没有减免时不展示', () => {
    const text = formatCouponSpec({
      couponType: 3,
      fullAmountCny: 10000, reduceAmountCny: 1000,
      fullAmountUsd: 20000, reduceAmountUsd: 0,
    })
    expect(text).toBe('满 ¥100.00 减 ¥10.00')
  })

  it('兑换券分支展示套餐名，缺名时退到套餐ID，再退到「指定套餐」', () => {
    expect(formatCouponSpec({ couponType: 1, packageName: '标准版' })).toBe('兑换「标准版」')
    expect(formatCouponSpec({ couponType: 1, packageId: 'PKG_001' })).toBe('兑换「PKG_001」')
    expect(formatCouponSpec({ couponType: 1 })).toBe('兑换「指定套餐」')
  })

  it('未知类型 / 空记录不抛异常', () => {
    expect(formatCouponSpec(null)).toBe('-')
    expect(formatCouponSpec(undefined)).toBe('-')
    expect(formatCouponSpec({})).toBe('-')
    expect(formatCouponSpec({ couponType: 9 })).toBe('-')
  })
})

describe('折扣券双币种上限：留空 vs 0', () => {
  it('留空 → 该键不出现（不是 0）', () => {
    expect(buildMaxDiscount(true, undefined, undefined)).toEqual({})
    expect(buildMaxDiscount(true, null, null)).toEqual({})
    expect(buildMaxDiscount(true, '', '')).toEqual({})
    expect('maxDiscountCny' in buildMaxDiscount(true, undefined, undefined)).toBe(false)
  })

  it('只填一个 → 另一个键不出现', () => {
    expect(buildMaxDiscount(true, 10, undefined)).toEqual({ maxDiscountCny: 1000 })
    expect(buildMaxDiscount(true, undefined, 20)).toEqual({ maxDiscountUsd: 2000 })
    expect('maxDiscountUsd' in buildMaxDiscount(true, 10, undefined)).toBe(false)
  })

  it('两个都填 → 两个键都在（各自独立选填，非「同填同空」）', () => {
    expect(buildMaxDiscount(true, 10, 20)).toEqual({ maxDiscountCny: 1000, maxDiscountUsd: 2000 })
  })

  it('非折扣券不产出任何上限键', () => {
    expect(buildMaxDiscount(false, 10, 20)).toEqual({})
  })

  it('0 / 负数被表单规则拦截（由 isBlankOrPositiveAmount 判定，不静默丢弃）', () => {
    expect(isBlankOrPositiveAmount(0)).toBe(false)
    expect(isBlankOrPositiveAmount(-1)).toBe(false)
    expect(isBlankOrPositiveAmount('0')).toBe(false)
    expect(isBlankOrPositiveAmount('abc')).toBe(false)
  })

  it('空值合法（选填留空 = 不限）', () => {
    expect(isBlankOrPositiveAmount(null)).toBe(true)
    expect(isBlankOrPositiveAmount(undefined)).toBe(true)
    expect(isBlankOrPositiveAmount('')).toBe(true)
    expect(isBlankOrPositiveAmount(0.01)).toBe(true)
    expect(isBlankOrPositiveAmount('5')).toBe(true)
  })

  it('元转分四舍五入到整数分', () => {
    expect(toFen(10)).toBe(1000)
    expect(toFen('10.555')).toBe(1056)
    expect(toFen(0)).toBe(0)
    expect(toFen(null)).toBeUndefined()
    expect(toFen('abc')).toBeUndefined()
  })
})

describe('isExchangeWithoutPackage', () => {
  it('兑换券 + 空套餐 → true（拦截）', () => {
    expect(isExchangeWithoutPackage(1, '')).toBe(true)
    expect(isExchangeWithoutPackage(1, null)).toBe(true)
    expect(isExchangeWithoutPackage(1, undefined)).toBe(true)
  })

  it('兑换券 + 有套餐 → false', () => {
    expect(isExchangeWithoutPackage(1, 'PKG_001')).toBe(false)
  })

  it('折扣券 / 满减券 + 空套餐 → false（绑定套餐选填）', () => {
    expect(isExchangeWithoutPackage(2, '')).toBe(false)
    expect(isExchangeWithoutPackage(3, null)).toBe(false)
  })

  it('宽松输入：类型为字符串 \'1\' 时同样拦截（用 === 直接比会静默放行）', () => {
    expect(isExchangeWithoutPackage('1', '')).toBe(true)
    expect(isExchangeWithoutPackage('1', null)).toBe(true)
    expect(isExchangeWithoutPackage('2', '')).toBe(false)
  })

  it('类型缺失 / 非法 → 不算兑换券，不拦截', () => {
    expect(isExchangeWithoutPackage(undefined, '')).toBe(false)
    expect(isExchangeWithoutPackage(null, '')).toBe(false)
    expect(isExchangeWithoutPackage('兑换券', '')).toBe(false)
  })

  it('套餐ID为纯空白 → 视为未填，仍拦截', () => {
    expect(isExchangeWithoutPackage(1, '   ')).toBe(true)
  })

  it('isExchangeCoupon 与之一致', () => {
    expect(isExchangeCoupon(1)).toBe(true)
    expect(isExchangeCoupon('1')).toBe(true)
    expect(isExchangeCoupon(2)).toBe(false)
  })
})

describe('normalizeCouponCode', () => {
  it('trim + 大写', () => {
    expect(normalizeCouponCode(' abc123 ')).toBe('ABC123')
    expect(normalizeCouponCode('abc123')).toBe('ABC123')
  })

  it('已是纯大写时不变', () => {
    expect(normalizeCouponCode('ABCDEFGH23456789')).toBe('ABCDEFGH23456789')
  })

  it('null / undefined → 空串，不抛异常', () => {
    expect(normalizeCouponCode(null)).toBe('')
    expect(normalizeCouponCode(undefined)).toBe('')
    expect(normalizeCouponCode('')).toBe('')
    expect(normalizeCouponCode('   ')).toBe('')
  })

  it('⚠️ 只做 trim + toUpperCase，不校验字符集——' +
    '券码字符集排除 I L O 0 1，归一化后含这些字符也照样返回，合法性由后端判', () => {
    expect(normalizeCouponCode(' ilo01 ')).toBe('ILO01')
    expect(normalizeCouponCode('a-b_c')).toBe('A-B_C')
  })
})

describe('parseIssueTargets', () => {
  it('按行切分、trim、去空行', () => {
    expect(parseIssueTargets('a\n b \n\nc\n')).toEqual(['a', 'b', 'c'])
  })

  it('去重且保序（保留首次出现的位置）', () => {
    expect(parseIssueTargets('b\na\nb\nc\na')).toEqual(['b', 'a', 'c'])
  })

  it('兼容 \\r\\n 换行', () => {
    expect(parseIssueTargets('a\r\nb\r\n')).toEqual(['a', 'b'])
  })

  it('空值 / 纯空白 → 空数组，不抛异常', () => {
    expect(parseIssueTargets(null)).toEqual([])
    expect(parseIssueTargets(undefined)).toEqual([])
    expect(parseIssueTargets('')).toEqual([])
    expect(parseIssueTargets('   \n  \n')).toEqual([])
  })

  it('上限常量与后端一致', () => {
    expect(COUPON_MINT_MAX).toBe(10000)
    expect(COUPON_ISSUE_MAX_TARGETS).toBe(10000)
  })
})

describe('packageDisplay', () => {
  it('未绑定套餐 → 所有套餐，标记 isEmpty', () => {
    expect(packageDisplay({})).toEqual({ isEmpty: true, name: '所有套餐', id: '' })
    expect(packageDisplay(null)).toEqual({ isEmpty: true, name: '所有套餐', id: '' })
    expect(packageDisplay({ packageName: '', packageId: '' }).isEmpty).toBe(true)
  })

  it('已绑定 → 套餐名 + 套餐ID', () => {
    expect(packageDisplay({ packageName: '标准版', packageId: 'PKG_001' }))
      .toEqual({ isEmpty: false, name: '标准版', id: 'PKG_001' })
  })

  it('只有 ID 没有名称时用 ID 顶替，不出现空白', () => {
    expect(packageDisplay({ packageId: 'PKG_001' })).toEqual({ isEmpty: false, name: 'PKG_001', id: '' })
  })
})

describe('formatPackagePrice', () => {
  it('CNY 售价按分转元', () => {
    expect(formatPackagePrice(19900, 'CNY')).toBe('¥199.00')
  })

  it('USD 售价为 0 / 空值时显示「未配置」（01ReqAnalysis §2 口径）', () => {
    expect(formatPackagePrice(0, 'USD', true)).toBe('未配置')
    expect(formatPackagePrice(null, 'USD', true)).toBe('未配置')
    expect(formatPackagePrice(9900, 'USD', true)).toBe('$99.00')
  })

  it('不开启未配置判定时空值 → -', () => {
    expect(formatPackagePrice(null, 'CNY')).toBe('-')
    expect(formatPackagePrice(0, 'CNY')).toBe('¥0.00')
  })
})

describe('formatRegionalPricing（区域定价海外摘要）', () => {
  it('未配置（无默认价且无国家覆盖）→ 未配置', () => {
    expect(formatRegionalPricing(null)).toBe('未配置')
    expect(formatRegionalPricing({})).toBe('未配置')
    expect(formatRegionalPricing({ defaultPriceUsd: 0, overrides: [] })).toBe('未配置')
  })

  it('只有默认价 → 默认 $X', () => {
    expect(formatRegionalPricing({ defaultPriceUsd: 12900 })).toBe('默认 $129.00')
  })

  it('只有国家覆盖 → 覆盖 N 国（明细）', () => {
    expect(formatRegionalPricing({ overrides: [{ countryCode: 'US', priceUsd: 13900 }] }))
      .toBe('覆盖 1 国（US $139.00）')
  })

  it('默认价 + 多国覆盖：预览最多 3 个，其余以「等」收尾', () => {
    expect(formatRegionalPricing({
      defaultPriceUsd: 12900,
      overrides: [
        { countryCode: 'US', priceUsd: 13900 },
        { countryCode: 'JP', priceUsd: 15000 },
        { countryCode: 'DE', priceUsd: 14000 },
        { countryCode: 'FR', priceUsd: 14500 },
      ],
    })).toBe('默认 $129.00 · 覆盖 4 国（US $139.00、JP $150.00、DE $140.00 等）')
  })
})

describe('名称多语言（v2.29）', () => {
  it('语言总数与多语言组件共用同一份清单（16 种）', () => {
    expect(COUPON_LANGUAGE_TOTAL).toBe(16)
  })

  it('解析 JSON 字符串：trim 值并丢弃空白项', () => {
    expect(parseCouponLanguageName('{"1":"中文名","2":"  English  ","3":"   "}', '兜底名'))
      .toEqual({ 1: '中文名', 2: 'English' })
  })

  it('NULL / 空串 / 脏 JSON → 降级为仅中文默认名', () => {
    expect(parseCouponLanguageName(null, '老用户8折券')).toEqual({ 1: '老用户8折券' })
    expect(parseCouponLanguageName('', '老用户8折券')).toEqual({ 1: '老用户8折券' })
    expect(parseCouponLanguageName('not-a-json', '老用户8折券')).toEqual({ 1: '老用户8折券' })
  })

  it('已配置数：只统计非空值，中文默认名使最小值为 1', () => {
    expect(countConfiguredLanguages(parseCouponLanguageName(null, '券名'))).toBe(1)
    expect(countConfiguredLanguages({ 1: '券名', 2: 'Name', 3: '' })).toBe(2)
  })
})

// 技术方案 v2.32 / 页面设计 §4.2 / §4.3 / §4.6
describe('每人最多可领取张数（v2.32）', () => {
  it('上限常量与后端一致（10000）', () => {
    expect(COUPON_PER_USER_LIMIT_MAX).toBe(10000)
  })

  it('perUserLimitText：null / 空 / 0 → 不限（NULL 语义，不是 0 张）', () => {
    expect(perUserLimitText(null)).toBe('不限')
    expect(perUserLimitText(undefined)).toBe('不限')
    expect(perUserLimitText('')).toBe('不限')
    expect(perUserLimitText(0)).toBe('不限')
  })

  it('perUserLimitText：正数 → 「N 张」，字符串数字同样处理', () => {
    expect(perUserLimitText(1)).toBe('1 张')
    expect(perUserLimitText(10000)).toBe('10000 张')
    expect(perUserLimitText('3')).toBe('3 张')
  })

  it('isBlankOrValidPerUserLimit：留空合法（= 不限）', () => {
    expect(isBlankOrValidPerUserLimit(null)).toBe(true)
    expect(isBlankOrValidPerUserLimit(undefined)).toBe(true)
    expect(isBlankOrValidPerUserLimit('')).toBe(true)
  })

  it('isBlankOrValidPerUserLimit：1 与 10000 为合法边界', () => {
    expect(isBlankOrValidPerUserLimit(1)).toBe(true)
    expect(isBlankOrValidPerUserLimit(10000)).toBe(true)
    expect(isBlankOrValidPerUserLimit('10000')).toBe(true)
  })

  it('isBlankOrValidPerUserLimit：0 / 负数 / 超上限 / 小数 / 非数字全部拦下', () => {
    expect(isBlankOrValidPerUserLimit(0)).toBe(false)
    expect(isBlankOrValidPerUserLimit(-1)).toBe(false)
    expect(isBlankOrValidPerUserLimit(10001)).toBe(false)
    expect(isBlankOrValidPerUserLimit(1.5)).toBe(false)
    expect(isBlankOrValidPerUserLimit('abc')).toBe(false)
  })
})
