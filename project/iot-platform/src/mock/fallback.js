// 通用兜底 mock：未单独造数的接口统一返回结构化占位数据，保证页面能打开、弹窗能操作
// 命中情况会记录在 window.__MOCK_MISSES__，便于后续按需补充真实造数
import { ok, flexibleData } from './response.js'

export function genericFallback({ apiPath, method }) {
    const misses = (window.__MOCK_MISSES__ = window.__MOCK_MISSES__ || [])
    if (!misses.includes(`${method} ${apiPath}`)) {
        misses.push(`${method} ${apiPath}`)
        console.debug('[mock] 未造数接口，走通用兜底:', method, apiPath)
    }

    // 统一返回非数组的「万能空数据」：
    // data.list / data.page.totalCount / data.map(...) / data.length 都可用，避免页面报错
    return ok(flexibleData([]), '操作成功（mock）')
}
