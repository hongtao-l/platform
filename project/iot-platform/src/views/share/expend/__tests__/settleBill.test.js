import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const expendSrc = readFileSync(resolve(here, '../index.vue'), 'utf8')
const incomeSrc = readFileSync(resolve(here, '../../income/index.vue'), 'utf8')
const modalSrc = readFileSync(resolve(here, '../../components/ExportMonthlyBillModal.vue'), 'utf8')
const expendApiSrc = readFileSync(resolve(here, '../../../../api/share/expend.js'), 'utf8')
const incomeApiSrc = readFileSync(resolve(here, '../../../../api/share/income.js'), 'utf8')

describe('分润支出列表：结算状态与操作列', () => {
    it('列表包含「结算状态」列与「操作」列', () => {
        expect(expendSrc).toContain("{ key: 'isSettled', title: '结算状态'")
        expect(expendSrc).toContain("{ key: 'action', title: '操作'")
        expect(expendSrc).toContain('已结算')
        expect(expendSrc).toContain('待结算')
    })

    it('已结算行操作列为空，仅待结算行展示「结算」按钮', () => {
        const start = expendSrc.indexOf("column.key === 'action'")
        const branch = expendSrc.slice(start, start + 300)
        expect(branch).toContain('record.isSettled !== 1')
        expect(branch).toContain('handleSettle(record)')
        expect(branch).toContain('结算')
    })

    it('点击结算弹出二次确认并调用单条结算接口，确认文案包含冻结提示', () => {
        expect(expendSrc).toContain('modal.confirm(')
        expect(expendSrc).toContain('确认后分润账单将会被冻结（完成结算），不会再允许修正！')
        expect(expendSrc).toContain('settleShareExpendBill(')
        expect(expendSrc).toContain('billIds: row.billIds')
    })
})

describe('分润支出「导出月账单」改为「批量操作」', () => {
    it('页面按钮文案改为批量操作', () => {
        expect(expendSrc).toContain('批量操作')
        expect(expendSrc).not.toContain('导出月账单')
    })

    it('批量操作弹窗透传 settled 事件刷新列表', () => {
        expect(expendSrc).toContain('@settled="getList"')
    })
})

describe('分润收益列表：仅增加结算状态列（上游控制）', () => {
    it('包含结算状态列但无操作列与结算方法', () => {
        expect(incomeSrc).toContain("{ key: 'isSettled', title: '结算状态'")
        expect(incomeSrc).toContain('已结算')
        expect(incomeSrc).toContain('待结算')
        expect(incomeSrc).not.toContain("key: 'action'")
        expect(incomeSrc).not.toContain('settleShareExpendBill')
    })

    it('分润收益的导出月账单入口保持不变', () => {
        expect(incomeSrc).toContain('导出月账单')
        expect(incomeSrc).toContain('<ExportMonthlyBillModal v-model="exportVisible" :type="2"')
    })
})

describe('月度弹窗：仅分润支出展示红色「结算账单」按钮', () => {
    it('弹窗标题按类型切换：支出=批量操作、收益=导出月账单', () => {
        expect(modalSrc).toContain(":title=\"isIncome ? '导出月账单' : '批量操作'\"")
    })

    it('结算账单按钮仅非收益类型展示，且位于导出 Excel 右侧', () => {
        expect(modalSrc).toContain("v-if=\"!isIncome\"")
        const exportIdx = modalSrc.indexOf('导出 Excel')
        const settleIdx = modalSrc.lastIndexOf('结算账单')
        expect(exportIdx).toBeGreaterThan(-1)
        expect(settleIdx).toBeGreaterThan(exportIdx)
        expect(modalSrc).toContain('danger')
    })

    it('月度结算二次确认文案固定，确认后调用月度结算接口', () => {
        expect(modalSrc).toContain('确认后该月份的所有分润账单将会被冻结（完成结算），不会再允许修正！')
        expect(modalSrc).toContain('settleExpendMonthlyBill(')
        expect(modalSrc).toContain('companyId: selectedCompany.value.companyId')
        expect(modalSrc).toContain("month: dayjs(selectedMonth.value).format('YYYY-MM')")
    })
})

describe('API 定义', () => {
    it('expend.js 新增单条/月度结算接口，income.js 不新增', () => {
        expect(expendApiSrc).toContain("request.Post('/profitShare/bill/settle'")
        expect(expendApiSrc).toContain("request.Post('/profitShare/bill/monthly/settle'")
        expect(incomeApiSrc).not.toContain('/profitShare/bill/settle')
        expect(incomeApiSrc).not.toContain('/profitShare/bill/monthly/settle')
    })
})
