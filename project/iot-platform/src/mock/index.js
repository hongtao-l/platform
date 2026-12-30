// Mock 层入口：开发环境下拦截 window.fetch，所有 API 请求返回本地 mock 数据（无需后端）
// 开启方式：.env.development 中 VITE_USE_MOCK="true"
// 关闭方式：VITE_USE_MOCK="false" 或删除该变量，即走 vite proxy 连接真实后端
import { MockResponse, ok } from './response.js'
import { coreHandlers } from './handlers/core.js'
import { applicationServiceHandlers } from './handlers/applicationService.js'
import { verificationHandlers } from './handlers/verification.js'
import { productManageHandlers } from './handlers/productManage.js'
import { csHelpCenterHandlers } from './handlers/csHelpCenter.js'
import { genericFallback } from './fallback.js'

const ALL_HANDLERS = [...coreHandlers, ...applicationServiceHandlers, ...verificationHandlers, ...productManageHandlers, ...csHelpCenterHandlers]

// 去掉 API 前缀，得到业务路径（如 /local/user/login → /user/login）
function normalizeApiPath(urlStr) {
    let pathname = ''
    try {
        pathname = new URL(urlStr, location.origin).pathname
    } catch {
        pathname = String(urlStr).split('?')[0]
    }
    const prefixes = [
        '/oldManagePlatform',
        '/oldPlatform',
        '/local',
        '/mock',
        '/ecoplatformapi',
        '/prod-api',
    ]
    for (const prefix of prefixes) {
        if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
            pathname = pathname.slice(prefix.length)
            break
        }
    }
    if (!pathname.startsWith('/')) pathname = `/${pathname}`
    return pathname.replace(/\/{2,}/g, '/') || '/'
}

function parseQuery(urlStr) {
    try {
        const u = new URL(urlStr, location.origin)
        const query = {}
        u.searchParams.forEach((val, key) => {
            if (query[key] !== undefined) {
                query[key] = Array.isArray(query[key]) ? [...query[key], val] : [query[key], val]
            } else {
                query[key] = val
            }
        })
        return query
    } catch {
        return {}
    }
}

function parseBody(body) {
    if (!body) return {}
    if (typeof body === 'string') {
        try {
            return JSON.parse(body)
        } catch {
            return {}
        }
    }
    if (typeof FormData !== 'undefined' && body instanceof FormData) {
        const obj = {}
        body.forEach((v, k) => { obj[k] = v })
        return obj
    }
    return body
}

function matchHandler(method, apiPath) {
    // 精确匹配优先；同一路径不同方法互不干扰
    return ALL_HANDLERS.find(h => h.path === apiPath && String(h.method).toUpperCase() === method)
}

let installed = false

export function installMock() {
    if (installed || typeof window === 'undefined') return
    if (import.meta.env.VITE_USE_MOCK !== 'true') return
    installed = true

    const originalFetch = window.fetch.bind(window)

    window.fetch = async (input, init = {}) => {
        const urlStr = typeof input === 'string' ? input : (input?.url || String(input))
        const method = String(init.method || input?.method || 'GET').toUpperCase()

        // 版本检查等静态文件走真实 fetch
        if (/version\.json(\?.*)?$/.test(urlStr)) {
            return new MockResponse({ buildTime: 1 })
        }
        // 非接口请求（同源静态资源等）走真实 fetch
        if (urlStr.startsWith('/src/') || urlStr.startsWith('/@') || urlStr.startsWith('/node_modules/')) {
            return originalFetch(input, init)
        }

        const apiPath = normalizeApiPath(urlStr)
        const query = parseQuery(urlStr)
        const body = parseBody(init.body)

        const handler = matchHandler(method, apiPath)
        let result
        try {
            if (handler) {
                result = await handler.handler({ apiPath, method, query, body, url: urlStr })
            } else {
                result = genericFallback({ apiPath, method, query, body })
            }
        } catch (err) {
            console.error('[mock] handler 执行异常:', method, apiPath, err)
            result = ok(null, `mock 处理异常：${err?.message || err}`)
        }
        return new MockResponse(result)
    }

    console.log('[mock] 本地 mock 已开启（VITE_USE_MOCK=true），所有接口走前端假数据')
}
