import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { buildQueryParams, ORDER_TAB_VAS, ORDER_TAB_SHARE } from '../tabMeta.js'

// 订单侧优惠券（couponCode / discountAmount）前端护栏；详情支付信息仍展示订单金额（orderAmount）。
//
// 关联：卡券-技术方案 v2.9 §4.3/§5.2/§6.11、卡券-页面设计 §4.9。
//
// 为什么用源码文本断言：本仓库没有组件挂载测试环境（无 @vue/test-utils/jsdom），
// 沿用 tabMeta.test.js 的静态校验范式。这里盯的是三类**静默**故障：
//  1. 纯数据列漏写 dataIndex → 单元格恒空白，不报错；
//  2. 搜索项加了输入框但参数组装处没带上 → 请求里没有 couponCode，筛选静默失效；
//  3. 「是否用券」误用 discountAmount === 0 判定 → 折扣率 1.0000 的折扣券显示为未用券。
//
// ⚠️ 字段名必须与后端 JSON 逐字一致（小驼峰）：couponCode / discountAmount / orderAmount。

const here = dirname(fileURLToPath(import.meta.url))
const orderTabSrc = readFileSync(resolve(here, '../OrderTab.vue'), 'utf8')
const searchFormSrc = readFileSync(resolve(here, '../searchForm.vue'), 'utf8')
const detailSrc = readFileSync(resolve(here, '../detail.vue'), 'utf8')

describe('列表优惠券两列（OrderTab.vue）', () => {
    it('列配置项两列齐备（优惠券码 / 优惠金额），订单金额已从列表移除', () => {
        expect(orderTabSrc).toContain("{ label: '优惠券码', value: 'couponCode' }")
        expect(orderTabSrc).toContain("{ label: '优惠金额', value: 'discountAmount' }")
        expect(orderTabSrc).not.toContain("{ label: '订单金额', value: 'orderAmount' }")
    })

    it('新增列默认不勾选（不改变老用户的默认表宽）', () => {
        const start = orderTabSrc.indexOf('const selectedColumns = ref([')
        const end = orderTabSrc.indexOf('])', start)
        const selected = orderTabSrc.slice(start, end)
        expect(selected).not.toContain('couponCode')
        expect(selected).not.toContain('discountAmount')
        expect(selected).not.toContain('orderAmount')
    })

    it('两列均由 hasCol 守卫，且纯数据列 couponCode 带 dataIndex（漏写会静默空白）', () => {
        expect(orderTabSrc).not.toContain("hasCol('orderAmount')")
        expect(orderTabSrc).toContain(
            "if (hasCol('couponCode')) list.push({ title: '优惠券码', dataIndex: 'couponCode', key: 'couponCode'",
        )
        expect(orderTabSrc).toContain(
            "if (hasCol('discountAmount')) list.push({ title: '优惠金额', key: 'discountAmount'",
        )
    })

    it('两个 bodyCell 分支齐备，且优惠金额以券码判空（D5：不得用金额 0 判定）', () => {
        expect(orderTabSrc).not.toContain("column.key === 'orderAmount'")
        expect(orderTabSrc).toContain("column.key === 'couponCode'")
        expect(orderTabSrc).toContain("column.key === 'discountAmount'")

        // 优惠金额分支：v-if 必须落在 couponCode 上
        const start = orderTabSrc.indexOf("column.key === 'discountAmount'")
        const branch = orderTabSrc.slice(start, start + 400)
        expect(branch).toContain('v-if="record.couponCode"')
        expect(branch).toContain('fmtPrice(record.discountAmount)')
        expect(branch, '不得用优惠金额 === 0 判定是否用券').not.toContain('discountAmount === 0')
    })
})

describe('搜索新增优惠券码（searchForm.vue）', () => {
    it('form 里有 couponCode，且输入框按 name=couponCode 绑定（可被 resetFields 重置）', () => {
        expect(searchFormSrc).toContain("couponCode: ''")
        expect(searchFormSrc).toContain('v-model:value="form.couponCode"')
        expect(searchFormSrc).toContain('<a-form-item name="couponCode">')
    })
})

describe('详情支付信息新增三项（detail.vue）', () => {
    it('订单金额 / 优惠金额 / 优惠券码 都在 paymentItems 里，且用 content 字段', () => {
        const start = detailSrc.indexOf('const paymentItems = computed(')
        const block = detailSrc.slice(start, detailSrc.indexOf('})', start))
        expect(block).toContain("key: 'orderAmount', label: '订单金额', content:")
        expect(block).toContain("key: 'discountAmount', label: '优惠金额',")
        expect(block).toContain("key: 'couponCode', label: '优惠券码', content:")
        // 不得使用 a-descriptions-item 子组件（项目统一 :items 数组）
        expect(block).not.toContain('children:')
    })

    it('优惠金额以券码判空，未用券显示 "-"（D5）', () => {
        const start = detailSrc.indexOf("key: 'discountAmount'")
        const block = detailSrc.slice(start, start + 300)
        expect(block).toContain('pi.couponCode ?')
    })
})

describe('查询/导出参数组装', () => {
    it('couponCode 随搜索条件透传（不被 buildQueryParams 剔重丢弃）', () => {
        const params = buildQueryParams({ couponCode: 'CPN001', orderId: 'O1' }, {}, ORDER_TAB_VAS)
        expect(params.couponCode).toBe('CPN001')
        // 分成订单 tab 复用同一组装：券码筛选两 tab 一致
        const shareParams = buildQueryParams({ couponCode: 'CPN001' }, {}, ORDER_TAB_SHARE)
        expect(shareParams.couponCode).toBe('CPN001')
    })

    it('未填券码时原样透传空串（后端按空串 = 不过滤）', () => {
        const params = buildQueryParams({ couponCode: '' }, {}, ORDER_TAB_VAS)
        expect(params.couponCode).toBe('')
    })
})
