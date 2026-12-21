import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
    DETAIL_COLUMNS,
    DETAIL_TABLE_WIDTH,
    currencySymbol,
    fen2yuanText,
    fmtAmountCny,
    fmtCountry,
    fmtExchangeRate,
    fmtRate4,
    fmtTrafficGb,
    fmtUnitPrice,
} from './detailColumns.js'

/**
 * 「按国家拆分明细」列与格式化口径（用户 UI 稿 2026-09-20 / 页面设计 §4.6 v11、v12）
 *
 * 本用例的**核心手法**：把 UI 稿里的 6 行示例数据原样搬进来，逐行断言渲染结果与
 * 截图上那 6 个字符串**逐字相等**。这样「列顺序被改」「单价少除一次 100」
 * 「CNY 行汇率冒出 7.2000」「金额的 ¥ 后少了空格」这类只在页面上静默显示错值的回归，
 * 都会在这里直接失败。
 *
 * UI 稿（原文；**汇率列为 v12 修正项**：截图写 2 位 `7.20`，用户当日追加指令要求
 * 「账单明细中和按国家拆分明细中的汇率，都应该显示 4 位小数」，故断言取 `7.2000`）：
 *
 * | 国家        | 流量消耗(G) | 币种 | 单价    | 汇率     | 统计金额(¥) |
 * | 中国大陆(CN) | 320.000 G  | CNY  | ¥0.80/G | -        | ¥ 256.00   |
 * | 美国(US)    | 80.000 G   | USD  | $0.10/G | 7.2000   | ¥ 57.60    |
 * | 日本(JP)    | 60.000 G   | USD  | $0.08/G | 7.2000   | ¥ 34.56    |
 * | 中国大陆(CN) | 200.000 G  | CNY  | ¥0.80/G | -        | ¥ 160.00   |
 * | 中国大陆(CN) | 360.000 G  | CNY  | ¥0.80/G | -        | ¥ 288.00   |
 * | 美国(US)    | 140.200 G  | USD  | $0.10/G | 7.2000   | ¥ 100.94   |
 *
 * ⚠️ 夹具刻意保留一个真实细节：**CNY 行的 exchangeRate 也是 7.2**（非 0）。
 * 后端 `BillOneCompany` 给每条明细都写入 `cfg.ExchangeRate` 出账快照，CNY 行并不例外；
 * 若前端按「汇率为空才显示 -」实现，CNY 行就会显示 7.2000 —— 与 UI 稿不符。
 */

/** [接口行, UI 稿国家, UI 稿流量, UI 稿币种, UI 稿单价, UI 稿汇率, UI 稿金额] */
const UI_MOCK_ROWS = [
    [
        { countryName: '中国大陆', countryCode: 'CN', trafficGb: 320, currency: 'CNY', unitPrice: 80, exchangeRate: 7.2, amount: 25600 },
        '中国大陆(CN)', '320.000 G', 'CNY', '¥0.80/G', '-', '¥ 256.00',
    ],
    [
        { countryName: '美国', countryCode: 'US', trafficGb: 80, currency: 'USD', unitPrice: 10, exchangeRate: 7.2, amount: 5760 },
        '美国(US)', '80.000 G', 'USD', '$0.10/G', '7.2000', '¥ 57.60',
    ],
    [
        { countryName: '日本', countryCode: 'JP', trafficGb: 60, currency: 'USD', unitPrice: 8, exchangeRate: 7.2, amount: 3456 },
        '日本(JP)', '60.000 G', 'USD', '$0.08/G', '7.2000', '¥ 34.56',
    ],
    [
        { countryName: '中国大陆', countryCode: 'CN', trafficGb: 200, currency: 'CNY', unitPrice: 80, exchangeRate: 7.2, amount: 16000 },
        '中国大陆(CN)', '200.000 G', 'CNY', '¥0.80/G', '-', '¥ 160.00',
    ],
    [
        { countryName: '中国大陆', countryCode: 'CN', trafficGb: 360, currency: 'CNY', unitPrice: 80, exchangeRate: 7.2, amount: 28800 },
        '中国大陆(CN)', '360.000 G', 'CNY', '¥0.80/G', '-', '¥ 288.00',
    ],
    [
        { countryName: '美国', countryCode: 'US', trafficGb: 140.2, currency: 'USD', unitPrice: 10, exchangeRate: 7.2, amount: 10094 },
        '美国(US)', '140.200 G', 'USD', '$0.10/G', '7.2000', '¥ 100.94',
    ],
]

describe('DETAIL_COLUMNS 列定义', () => {
    it('表头文案与顺序必须与 UI 稿逐字一致（6 列，多一列少一列都算回归）', () => {
        expect(DETAIL_COLUMNS.map(c => c.title)).toEqual([
            '国家', '流量消耗(G)', '币种', '单价', '汇率', '统计金额(¥)',
        ])
    })

    it('列 key 与后端 detail 字段一一对应（模板按 key 分发 bodyCell）', () => {
        expect(DETAIL_COLUMNS.map(c => c.key)).toEqual([
            'countryName', 'trafficGb', 'currency', 'unitPrice', 'exchangeRate', 'amount',
        ])
    })

    it('不含原币金额列', () => {
        const keys = DETAIL_COLUMNS.map(c => c.key)
        // v31：后端 `TrafficBillDetailItem.amountOriginal` 已删除，
        // 本断言兼作「前端不得再接回该字段」的护栏
        expect(keys).not.toContain('amountOriginal')
    })

    it('表格横向滚动宽度 = 各列宽之和（避免模板里另写一个漂移的数字）', () => {
        expect(DETAIL_TABLE_WIDTH).toBe(DETAIL_COLUMNS.reduce((s, c) => s + c.width, 0))
        expect(DETAIL_TABLE_WIDTH).toBe(820)
    })
})

describe('模板接线护栏（列 key ↔ BillDetailDrawer.vue 的 #bodyCell 分支）', () => {
    // 上面所有用例都只验证「格式化函数算得对」，但**列与模板的接线**是第 4 个易错点：
    // 往 DETAIL_COLUMNS 加了一列却忘了写 `column.key === 'xxx'` 分支时，页面会安静地
    // 渲染出一列空白（不报错、不告警）。故此处直接读 SFC 源码做静态接线断言。
    const sfc = readFileSync(
        resolve(dirname(fileURLToPath(import.meta.url)), 'components/BillDetailDrawer.vue'),
        'utf8',
    )

    it('每一列在组件里都有对应的 #bodyCell 分支', () => {
        DETAIL_COLUMNS.forEach((col) => {
            expect(sfc).toContain(`column.key === '${col.key}'`)
        })
    })

    it('组件使用共享列定义与共享宽度，不得另写一份（防止两处漂移）', () => {
        expect(sfc).toContain(':columns="DETAIL_COLUMNS"')
        expect(sfc).toContain(':scroll="{ x: DETAIL_TABLE_WIDTH }"')
        expect(sfc).not.toContain('const columns = [')
    })

    it('账单 Descriptions 的「汇率(USD→CNY)」必须走共享 fmtRate4（4 位小数，v12）', () => {
        expect(sfc).toContain("fmtRate4(data.exchangeRate)")
        // 反向护栏：不得再直接渲染原始值（7.2 会少两位）
        expect(sfc).not.toContain("content: data.exchangeRate ?? '—'")
    })

    it('组件内不得再内联拼金额/汇率格式（口径必须只存在于本模块）', () => {
        expect(sfc).not.toContain('fen2yuan(record.amount)')
        expect(sfc).not.toContain('fmtOriginAmount')
    })
})

describe('UI 稿 6 行示例：整行渲染必须与截图字符串逐字相等', () => {
    it.each(UI_MOCK_ROWS)('第 %# 行', (row, country, traffic, currency, unitPrice, rate, amount) => {
        expect(fmtCountry(row)).toBe(country)
        expect(fmtTrafficGb(row.trafficGb)).toBe(traffic)
        expect(row.currency).toBe(currency)
        expect(fmtUnitPrice(row)).toBe(unitPrice)
        expect(fmtExchangeRate(row)).toBe(rate)
        expect(fmtAmountCny(row.amount)).toBe(amount)
    })
})

describe('fmtUnitPrice 单价（分 → 元，最易 100 倍偏差的一列）', () => {
    it('unitPrice 单位是「分」：80 → ¥0.80/G，绝不显示成 ¥80.00/G', () => {
        const text = fmtUnitPrice({ currency: 'CNY', unitPrice: 80 })
        expect(text).toBe('¥0.80/G')
        // 反向护栏：把「分」直接当「元」展示的错误实现会得到 ¥80.00/G
        expect(text).not.toBe('¥80.00/G')
    })

    it('USD 行按币种换符号，且**不再**把汇率拼进本列（v11 起汇率独立成列）', () => {
        const text = fmtUnitPrice({ currency: 'USD', unitPrice: 10, exchangeRate: 7.2 })
        expect(text).toBe('$0.10/G')
        expect(text).not.toContain('×')
        expect(text).not.toContain('7.2')
    })

    it('单价为 0（配置成 0 元单价的历史数据）显示 ¥0.00/G，不显示空', () => {
        expect(fmtUnitPrice({ currency: 'CNY', unitPrice: 0 })).toBe('¥0.00/G')
    })

    it('unitPrice 为空/缺失时按 0.00 展示（不抛错、不显示 NaN）', () => {
        expect(fmtUnitPrice({ currency: 'CNY', unitPrice: null })).toBe('¥0.00/G')
        expect(fmtUnitPrice({ currency: 'CNY' })).toBe('¥0.00/G')
    })

    it('record 为空返回占位符（抽屉初始化阶段 details 可能含空元素）', () => {
        expect(fmtUnitPrice(null)).toBe('—')
        expect(fmtUnitPrice(undefined)).toBe('—')
    })
})

describe('fmtExchangeRate 汇率（只对 USD 行有值）', () => {
    it('USD 行固定 4 位小数（v12）：7.2 → 7.2000、7.25 → 7.2500', () => {
        expect(fmtExchangeRate({ currency: 'USD', exchangeRate: 7.2 })).toBe('7.2000')
        expect(fmtExchangeRate({ currency: 'USD', exchangeRate: 7.25 })).toBe('7.2500')
    })

    it('CNY 行一律显示 `-`，即使后端返回了非 0 汇率（真实形态：每条明细都带出账快照汇率）', () => {
        expect(fmtExchangeRate({ currency: 'CNY', exchangeRate: 7.2 })).toBe('-')
        expect(fmtExchangeRate({ currency: 'CNY', exchangeRate: 0 })).toBe('-')
    })

    it('USD 行汇率为 0/空/缺失时回落 `-`，不显示 0.0000（0 会被读成真实汇率）', () => {
        expect(fmtExchangeRate({ currency: 'USD', exchangeRate: 0 })).toBe('-')
        expect(fmtExchangeRate({ currency: 'USD', exchangeRate: null })).toBe('-')
        expect(fmtExchangeRate({ currency: 'USD' })).toBe('-')
    })

    it('汇率字符串形态同样处理（接口小数可能被序列化为字符串）', () => {
        expect(fmtExchangeRate({ currency: 'USD', exchangeRate: '7.2000' })).toBe('7.2000')
        expect(fmtExchangeRate({ currency: 'USD', exchangeRate: '7.2' })).toBe('7.2000')
    })

    it('record 为空返回 `-`', () => {
        expect(fmtExchangeRate(null)).toBe('-')
        expect(fmtExchangeRate(undefined)).toBe('-')
    })
})

describe('fmtRate4 汇率基础口径（账单 Descriptions 与表格「汇率」列共用）', () => {
    it('固定 4 位小数并补齐尾零：7.2 → 7.2000、7.1234 → 7.1234、7.1 → 7.1000', () => {
        expect(fmtRate4(7.2)).toBe('7.2000')
        expect(fmtRate4(7.1)).toBe('7.1000')
        expect(fmtRate4(7.1234)).toBe('7.1234')
        expect(fmtRate4('7.2000')).toBe('7.2000')
    })

    it('超过 4 位时按 4 位舍入（后端 decimal(10,4)，第 5 位只可能来自手工造数）', () => {
        expect(fmtRate4(7.12344)).toBe('7.1234')
        expect(fmtRate4(7.12346)).toBe('7.1235')
    })

    it('永不输出 2 位：7.2 输出 7.2000 而非 7.20（与 Excel 导出 decimal(10,4) 对齐）', () => {
        expect(fmtRate4(7.2)).not.toBe('7.20')
        expect(fmtRate4(7.2)).toMatch(/^\d+\.\d{4}$/)
    })

    it('值不可用（缺省/空串/非数字/0/负数）返回空串，由调用方决定占位符', () => {
        expect(fmtRate4(null)).toBe('')
        expect(fmtRate4(undefined)).toBe('')
        expect(fmtRate4('')).toBe('')
        expect(fmtRate4('abc')).toBe('')
        expect(fmtRate4(0)).toBe('')
        expect(fmtRate4(-1)).toBe('')
    })
})

describe('fmtAmountCny 统计金额（¥ 与金额之间有且仅有一个空格）', () => {
    it('分 → 元且带空格：25600 → "¥ 256.00"', () => {
        expect(fmtAmountCny(25600)).toBe('¥ 256.00')
    })

    it('空格是硬要求：不得输出 "¥256.00"（UI 稿逐字如此）', () => {
        expect(fmtAmountCny(5760)).not.toBe('¥57.60')
        expect(fmtAmountCny(5760)).toMatch(/^¥ \d+\.\d{2}$/)
    })

    it('金额为空/0 时显示 ¥ 0.00（金额为 0 的明细行仍要有值）', () => {
        expect(fmtAmountCny(0)).toBe('¥ 0.00')
        expect(fmtAmountCny(null)).toBe('¥ 0.00')
    })
})

describe('fmtCountry 国家（国家名 + (国家码) 降级链）', () => {
    it('名称与码齐全 → "名称(码)"', () => {
        expect(fmtCountry({ countryName: '中国大陆', countryCode: 'CN' })).toBe('中国大陆(CN)')
    })

    it('名称缺失 → 只显示国家码（后端国家表查不到该码时的真实形态）', () => {
        expect(fmtCountry({ countryCode: 'ZZ' })).toBe('ZZ')
    })

    it('码缺失但名称有 → 只显示名称，不显示空括号', () => {
        expect(fmtCountry({ countryName: '未知地区' })).toBe('未知地区')
    })

    it('两者皆空 → 未知（模板对该值另有 tooltip 说明「按海外默认价计价」）', () => {
        expect(fmtCountry({ countryName: '', countryCode: '' })).toBe('未知')
        expect(fmtCountry(null)).toBe('未知')
        expect(fmtCountry(undefined)).toBe('未知')
    })
})

describe('fmtTrafficGb 流量消耗（3 位小数 + 空格 + G）', () => {
    it('固定 3 位小数：320 → "320.000 G"、140.2 → "140.200 G"', () => {
        expect(fmtTrafficGb(320)).toBe('320.000 G')
        expect(fmtTrafficGb(140.2)).toBe('140.200 G')
    })

    it('空格是硬要求（与旧列「320.000 GB」形态不同，列名亦已改为「流量消耗(G)」）', () => {
        expect(fmtTrafficGb(320)).not.toBe('320.000GB')
        expect(fmtTrafficGb(320)).not.toBe('320.000 GB ')
    })

    it('空值/非法值按 0.000 展示，绝不显示 NaN', () => {
        expect(fmtTrafficGb(null)).toBe('0.000 G')
        expect(fmtTrafficGb(undefined)).toBe('0.000 G')
        expect(fmtTrafficGb('abc')).toBe('0.000 G')
    })
})

describe('币种与分元换算（基础口径）', () => {
    it('currencySymbol：USD → $，其余 → ¥', () => {
        expect(currencySymbol('USD')).toBe('$')
        expect(currencySymbol('CNY')).toBe('¥')
        expect(currencySymbol('')).toBe('¥')
        expect(currencySymbol(undefined)).toBe('¥')
    })

    it('fen2yuanText 与 @/utils/index.js#fen2yuan 同实现', () => {
        expect(fen2yuanText(100)).toBe('1.00')
        expect(fen2yuanText(1)).toBe('0.01')
        expect(fen2yuanText(0)).toBe('0.00')
        expect(fen2yuanText(null)).toBe('0.00')
        expect(fen2yuanText('')).toBe('0.00')
    })
})
