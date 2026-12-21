import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 「账户明细」抽屉收支明细表格：收支类型列护栏（页面设计 §八 v3，2026-11-11）
 *
 * 缺陷史：
 * - 列宽 140（可用内容宽 108）+ `a-tag` 默认 `nowrap`（`inline-block`，宽度不受单元格约束）
 *   ⇒ 最长类型实测 184.8px，越界压住「交易摘要」；
 * - 折行方案（v2/v2.1）虽不越界，但把类型折成两行；**用户最终选择「不换行 + 加宽列」**；
 * - 另需牢记：antdv `Tag` 只渲染 `filterEmpty(slots.default())[0]`，`a-tag` 内**只能有一个子节点**
 *   （`<template v-for>` 会被摊平，v2 初版因此只剩「支出-」）。
 *
 * 故本文件钉死三件事：**列足够宽**、**列内只有一个文本子节点**、**scroll.x 不小于列宽之和**。
 * 说明：本仓库前端无 `@vue/test-utils`（`front/package.json` 仅 vitest），且 `antdv-next` 组件
 * 无法在 vitest 的 Node ESM 下导入，故沿用仓库既有的**源码扫描**手法；渲染/宽度实证用
 * headless Chrome 加载真实 `antdv-next` `Tag` 完成，结论见
 * `herness/02-技术设计/web端/单元测试/收支明细-收支类型列折行-单元测试.md`。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const DRAWER = readFileSync(resolve(HERE, '../AccountDetailDrawer.vue'), 'utf8')
/** 企业端「收支明细」同功能页（同一缺陷、同一修法） */
const INCOME_DRAWER = readFileSync(
    resolve(HERE, '../../../../cost/fundmanage/Income2expenditure/components/IncomeDrawer.vue'),
    'utf8'
)

/** 单元格 padding-inline（antd 默认 16px × 2） */
const CELL_PADDING = 32
/** 实测最宽标签「支出-私有云费用-COS对象存储」在 a-tag 12px 字号下的宽度（headless Chrome 实测 184.8） */
const WIDEST_LABEL_PX = 184.8

function columnWidthOf(key) {
    const m = DRAWER.match(new RegExp(`\\{\\s*key:\\s*'${key}'[^}]*width:\\s*(\\d+)`))
    return m ? Number(m[1]) : null
}

describe('收支类型列：宽度必须单行放下最宽类型', () => {
    it('列宽 ≥ 最宽标签 + 单元格 padding（184.8 + 32 = 216.8，取 230 留余量）', () => {
        const width = columnWidthOf('type')
        expect(width).not.toBeNull()
        expect(width).toBeGreaterThanOrEqual(Math.ceil(WIDEST_LABEL_PX + CELL_PADDING))
        expect(width).toBe(230)
    })

    it('列宽不得回退到装不下的旧值（140 / 170）', () => {
        const width = columnWidthOf('type')
        expect(width).not.toBe(140)
        expect(width).not.toBe(170)
    })

    it('保留 ellipsis 兜底：将来出现更长类型时单元格裁剪，而不是越界压住「交易摘要」', () => {
        const m = DRAWER.match(/\{\s*key:\s*'type'[^}]*\}/)
        expect(m?.[0]).toContain('ellipsis: true')
    })
})

describe('收支类型单元格：a-tag 内只允许一个文本子节点', () => {
    it('渲染为单文本插值，不得在 a-tag 内使用 v-for / <wbr>（Tag 只取第一个子节点）', () => {
        const cell = DRAWER.slice(DRAWER.indexOf("column.key === 'type'"), DRAWER.indexOf("column.key === 'amount'"))
        expect(cell).toContain('<a-tag :color="record.type === 1 ? \'green\' : \'red\'">{{ getTradeLabel(record) }}</a-tag>')
        expect(cell).not.toContain('v-for')
        expect(cell).not.toContain('<wbr')
        expect(cell).not.toContain('<template v-for')
    })

    it('不再依赖已删除的 TradeTypeTag 组件 / splitTradeTypeLabel 折行方案', () => {
        expect(DRAWER).not.toContain('TradeTypeTag')
        expect(DRAWER).not.toContain('splitTradeTypeLabel')
        expect(DRAWER).not.toContain('trade-type-tag')
    })
})

describe('表格与抽屉：横向布局自洽', () => {
    it('scroll.x 不小于列宽之和（否则 antd 会压缩列宽、类型标签重新越界）', () => {
        // 只统计 columns 定义段的 width（模板里没有 width: N 这种写法）
        const columnsBlock = DRAWER.slice(DRAWER.indexOf('const columns = ['), DRAWER.indexOf('const tablePagination'))
        const columnWidths = [...columnsBlock.matchAll(/width:\s*(\d+)/g)].map((m) => Number(m[1]))
        expect(columnWidths.length).toBeGreaterThanOrEqual(10)
        const sum = columnWidths.reduce((a, b) => a + b, 0)
        const scrollX = Number(DRAWER.match(/:scroll="\{ x: (\d+) \}"/)?.[1])
        expect(scrollX).toBeGreaterThanOrEqual(sum)
    })

    it('抽屉宽度 1200px', () => {
        expect(DRAWER).toContain(':size="1200"')
        expect(DRAWER).not.toContain(':size="900"')
    })

    it('仍为 :columns + #bodyCell 声明式表格，无 a-table-column', () => {
        expect(DRAWER).toContain('#bodyCell')
        expect(DRAWER).not.toContain('a-table-column')
    })
})

describe('交易摘要悬浮提示：必须用 a-tooltip，不能用浏览器原生 title', () => {
    it('列上用 ellipsis:{showTitle:false} 关掉 td 上的原生 title（延迟由浏览器控制，约 1s）', () => {
        expect(DRAWER).toContain('ellipsis: { showTitle: false }')
        // 不允许退回 `ellipsis: true`（会给 td 写 title 属性）
        expect(DRAWER).not.toMatch(/key:\s*'tradeSummary'[^}]*ellipsis:\s*true/)
    })

    it('#bodyCell 用 a-tooltip 包裹省略文本，延迟显式写入 0.1s（实测约 110ms 弹出）', () => {
        const cell = DRAWER.slice(DRAWER.indexOf("column.key === 'tradeSummary'"), DRAWER.indexOf("column.key === 'amount'"))
        expect(cell).toContain(':title="record.tradeSummary"')
        expect(cell).toContain(':mouse-enter-delay="0.1"')
        expect(cell).toContain('class="trade-summary-ellipsis"')
    })

    it('样式块保留单行省略（.trade-summary-ellipsis + text-overflow: ellipsis）', () => {
        const style = DRAWER.slice(DRAWER.indexOf('<style scoped>')).replace(/\/\*[\s\S]*?\*\//g, '')
        expect(style).toContain('.trade-summary-ellipsis')
        expect(style).toContain('text-overflow: ellipsis')
        expect(style).toContain('white-space: nowrap')
    })

    it('企业端同功能页（IncomeDrawer）已同步同一修法，避免两端表现不一致', () => {
        expect(INCOME_DRAWER).toContain('ellipsis: { showTitle: false }')
        expect(INCOME_DRAWER).toContain(':mouse-enter-delay="0.1"')
        expect(INCOME_DRAWER).toContain('class="trade-summary-ellipsis"')
        expect(INCOME_DRAWER).not.toMatch(/key:\s*'tradeSummary'[^}]*ellipsis:\s*true/)
    })
})

describe('消费账户 / 企业端同源抽屉（IncomeDrawer）：与平台端口径对齐', () => {
    // cost/consumptionAccount 的「收支明细」按钮与 cost/fundmanage/Income2expenditure 页面共用这一个抽屉
    const typeColOf = (src) => {
        const m = src.match(/\{\s*title:\s*'收支类型'[^}]*width:\s*(\d+)/)
        return m ? Number(m[1]) : null
    }
    const scrollXOf = (src) => Number(src.match(/:scroll="\{ x: (\d+) \}"/)?.[1])
    const colsSum = (src) => {
        const block = src.slice(src.indexOf('const columns = ['), src.indexOf('const columns = [') + 4000)
        return [...block.matchAll(/width:\s*(\d+)/g)].map((m) => Number(m[1])).reduce((a, b) => a + b, 0)
    }

    it('收支类型列宽与平台端一致（a-tag 12px 口径：≥184.8 + 32 = 216.8，取 230）', () => {
        const width = typeColOf(INCOME_DRAWER)
        expect(width).not.toBeNull()
        expect(width).toBeGreaterThanOrEqual(Math.ceil(WIDEST_LABEL_PX + CELL_PADDING))
        expect(width).toBe(230)
        // 平台端列定义以 key 开头，用 columnWidthOf 取
        expect(columnWidthOf('type')).toBe(width)
    })

    it('scroll.x 不小于列宽之和（列宽和 1830 ⇒ 1850）', () => {
        expect(scrollXOf(INCOME_DRAWER)).toBeGreaterThanOrEqual(colsSum(INCOME_DRAWER))
        expect(scrollXOf(INCOME_DRAWER)).toBe(1850)
    })

    it('抽屉宽度与平台端一致（1200px）', () => {
        expect(INCOME_DRAWER).toContain(':size="1200"')
        expect(INCOME_DRAWER).not.toContain(':size="1120"')
    })

    it('收支类型视觉统一为绿/红 a-tag（单文本子节点），且不引入折行分段方案', () => {
        const TAG_MARKUP = "<a-tag :color=\"record.type === 1 ? 'green' : 'red'\">{{ getTradeLabel(record) }}</a-tag>"
        expect(DRAWER).toContain(TAG_MARKUP)
        expect(INCOME_DRAWER).toContain(TAG_MARKUP)
        ;[DRAWER, INCOME_DRAWER].forEach((src) => {
            expect(src).not.toContain('<wbr')
            expect(src).not.toContain('splitTradeTypeLabel')
            // 不得退回纯文本 span（两处口径要一致）
            expect(src).not.toContain('<span>{{ getTradeLabel(record) }}</span>')
        })
    })

    it('两处收支类型列都带 ellipsis 兜底（更长类型裁剪而非越界）', () => {
        ;[DRAWER, INCOME_DRAWER].forEach((src) => {
            const col = src.slice(src.indexOf("'收支类型'"), src.indexOf("'收支类型'") + 120)
            expect(col).toContain('ellipsis: true')
        })
    })
})
