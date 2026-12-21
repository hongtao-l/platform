import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 流量套餐列表「卡商」列展示流量池名称护栏（流量池管理-页面设计 §5.3 / §11）
 *
 * 需求：`/traffic/package` 流量套餐列表，卡商列下面把流量池名字也显示出来。
 *
 * **为什么用源码断言**：本仓库前端测试环境没有 `@vue/test-utils`，列渲染只存在于
 * SFC 模板中、没有可导出的纯函数。沿用 `views/cost/trafficBill/index.test.js` 的
 * 源码扫描手法，断言「卡商列仍有 merchantName 分支」「分支内有 poolName 且有值才渲染」，
 * 防止后续重排模板时把流量池副标题丢掉。
 */

const HERE = dirname(fileURLToPath(import.meta.url))
const SFC = readFileSync(resolve(HERE, '../index.vue'), 'utf8')

describe('flowPool/package · 卡商列展示流量池名称', () => {
    it('保留卡商列定义（dataIndex=merchantName）', () => {
        expect(SFC).toMatch(/key:\s*'merchantName'/)
    })

    it('卡商列模板仍展示卡商名称', () => {
        expect(SFC).toMatch(/column\.key === 'merchantName'[\s\S]*record\.merchantName \|\| '-'/)
    })

    it('卡商名称下方以蓝色字展示流量池名称，且仅在 poolName 有值时渲染', () => {
        expect(SFC).toMatch(/<div v-if="record\.poolName" class="sub-text pool-name">流量池：\{\{ record\.poolName \}\}<\/div>/)
        expect(SFC).toMatch(/\.pool-name\s*\{\s*color:\s*#1677ff;\s*\}/)
    })
})
