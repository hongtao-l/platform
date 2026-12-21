import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 设备流量账单列表页（`cost/traffic-bill`）「去掉汇总条」护栏（页面设计 §4.6 v14 / 技术方案 §4.6.1 v25）
 *
 * 用户指令：「去掉 finance/traffic/bill/list 接口的 statistics 返回，前端 cost/traffic-bill
 * 设备流量账单也去掉"汇总（仅当前页）"」。
 *
 * **为什么要用源码断言而不是渲染断言**：本仓库前端测试环境**没有 `@vue/test-utils`**
 * （`front/package.json` 只有 vitest，测试都是纯模块级），页面里没有任何可被导出的纯函数
 * 承担「是否渲染汇总条」这件事 —— 它只体现在模板与那几个被删掉的 computed 上。
 * 因此沿用同目录 `detailColumns.test.js` 已建立的**源码扫描**手法：把 SFC 原文读进来做断言，
 * 这样「有人把汇总条加回来」「有人重新读 res.data.statistics」都会在这里直接失败。
 *
 * 注意：断言只针对**代码构造**（标识符、模板标签、历史文案），不针对注释措辞，
 * 故页面上保留一句说明性注释不会误伤本用例。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, 'index.vue'), 'utf8')
const API = readFileSync(resolve(HERE, '../../../api/finance/traffic.js'), 'utf8')

describe('cost/traffic-bill 账单列表：v25 去掉汇总条', () => {
    it('模板中不得再出现汇总条本体与汇总标题行', () => {
        // 汇总条曾用 a-descriptions 渲染；标题行是 .summary-tip
        expect(SFC).not.toContain('a-descriptions')
        expect(SFC).not.toContain('summary-tip')
    })

    it('两代汇总标题文案都不得再出现（含用户点名去掉的「汇总（仅当前页）」）', () => {
        expect(SFC).not.toContain('汇总（仅当前页）')
        expect(SFC).not.toContain('汇总（全部筛选结果）')
    })

    it('不得再保留汇总相关的状态与派生量（删干净，不是隐藏）', () => {
        expect(SFC).not.toContain('const statistics')
        expect(SFC).not.toContain('statistics.value')
        expect(SFC).not.toContain('const summary')
        expect(SFC).not.toContain('summaryItems')
        expect(SFC).not.toContain('summaryTitle')
        expect(SFC).not.toContain('summaryIsFull')
    })

    it('列表请求只消费 list 与 page，不得再读取 statistics 字段', () => {
        expect(SFC).toContain('res.data?.list')
        expect(SFC).toContain('res.data?.page?.totalCount')
        // 全文件零残留：一旦重新引入汇总，必然要读 statistics
        expect(SFC).not.toContain('statistics')
    })

    it('本次不动接口路径：仍调用 /finance/traffic/bill/list', () => {
        expect(API).toContain('"/finance/traffic/bill/list"')
    })
})
