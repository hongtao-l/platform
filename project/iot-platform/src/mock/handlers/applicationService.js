// 重点模块 mock：应用管理（应用列表 / 系统平台 / 应用配置-推荐位 / 商户号）
// 数据保存在内存中，增删改会在当前会话内生效（刷新页面后重置）
import { ok, toPage, nowSec } from '../response.js'

let appSeed = 100
let platformSeed = 1000

const apps = [
    {
        id: 1,
        appName: 'SeeMoCam',
        appCode: 'APP20260001',
        appId: '1000001',
        packageName: 'com.seem.seeamcam',
        logoUrl: '',
        companyId: '1001',
        companyName: '示例智能科技有限公司',
        paymentMethod: 2,
        totalPlatform: 3,
        validPlatform: 2,
        operationTags: [
            { platformType: 1, operationMode: 2 },
            { platformType: 2, operationMode: 2 },
        ],
        multilingual: { '1': 'SeeMoCam' },
        createdAt: nowSec() - 86400 * 90,
    },
    {
        id: 2,
        appName: '智能看护',
        appCode: 'APP20260002',
        appId: '1000002',
        packageName: 'com.example.carecam',
        logoUrl: '',
        companyId: '1001',
        companyName: '示例智能科技有限公司',
        paymentMethod: 1,
        totalPlatform: 2,
        validPlatform: 1,
        operationTags: [
            { platformType: 2, operationMode: 1 },
        ],
        multilingual: { '1': '智能看护' },
        createdAt: nowSec() - 86400 * 30,
    },
]

const platforms = [
    {
        id: 1001,
        appCode: 'APP20260001',
        platformType: 1,
        region: 1,
        operationMode: 2,
        appId: '1000001',
        packageName: 'com.seem.seeamcam',
        status: 3,
        version: '1.2.0',
        createdAt: nowSec() - 86400 * 60,
    },
    {
        id: 1002,
        appCode: 'APP20260001',
        platformType: 2,
        region: 1,
        operationMode: 2,
        appId: '1000001',
        packageName: 'com.seem.seeamcam',
        status: 2,
        version: '1.2.0',
        createdAt: nowSec() - 86400 * 10,
    },
    {
        id: 1003,
        appCode: 'APP20260001',
        platformType: 2,
        region: 2,
        operationMode: 2,
        appId: 'com.seem.seeamcam',
        packageName: '',
        status: 4,
        rejectReason: '包名与应用不一致，请核实后重新提交',
        version: '1.2.0',
        createdAt: nowSec() - 86400 * 5,
    },
    {
        id: 1004,
        appCode: 'APP20260002',
        platformType: 2,
        region: 1,
        operationMode: 1,
        appId: '1000002',
        packageName: 'com.example.carecam',
        status: 3,
        version: '1.0.0',
        createdAt: nowSec() - 86400 * 20,
    },
]

const recommendSlots = [
    { id: 1, appCode: 'APP20260001', name: '首页顶部推荐位', code: 'home_top_1', createdAt: nowSec() - 86400 * 40 },
    { id: 2, appCode: 'APP20260001', name: '我的页面推广位', code: 'mine_promo_1', createdAt: nowSec() - 86400 * 20 },
]

const merchants = [
    {
        id: 1,
        companyId: '0',
        name: '平台支付宝商户',
        channel: 1,
        merchantId: '2021000000000001',
        appId: '',
        status: 1,
        createdAt: nowSec() - 86400 * 100,
    },
    {
        id: 2,
        companyId: '1001',
        name: '企业Stripe商户',
        channel: 12,
        merchantId: 'acct_1MockStripe',
        appId: 'pk_test_mock',
        status: 1,
        createdAt: nowSec() - 86400 * 40,
    },
]

let slotSeed = 100
let merchantSeed = 100

const filterApps = (params = {}) => apps
    .filter(a => {
        if (params.appName && !a.appName.includes(params.appName)) return false
        if (params.appCode && !a.appCode.includes(params.appCode)) return false
        if (params.appId && !String(a.appId).includes(String(params.appId))) return false
        if (params.packageName && !String(a.packageName || '').includes(params.packageName)) return false
        if (params.companyId && String(a.companyId) !== String(params.companyId)) return false
        return true
    })

export const applicationServiceHandlers = [
    // ---------- 应用 ----------
    {
        method: 'POST',
        path: '/app/list',
        handler({ body }) {
            const list = filterApps(body || {})
            return ok(toPage(list, body || {}))
        },
    },
    {
        method: 'GET',
        path: '/app/getAppList',
        handler({ query }) {
            return ok(filterApps(query || {}))
        },
    },
    {
        method: 'GET',
        path: '/app/getAppListByPermission',
        handler() {
            return ok(apps)
        },
    },
    {
        method: 'GET',
        path: '/app/listAppWithPlatforms',
        handler() {
            return ok(apps)
        },
    },
    {
        method: 'GET',
        path: '/app/detail',
        handler({ query }) {
            return ok(apps.find(a => String(a.id) === String(query.id)) || null)
        },
    },
    {
        method: 'GET',
        path: '/app/getByAppId',
        handler({ query }) {
            return ok(apps.find(a => a.appCode === query.appCode || a.appId === query.appId) || null)
        },
    },
    {
        method: 'GET',
        path: '/app/generateAppId',
        handler() {
            return ok(`APP${Date.now().toString().slice(-8)}`)
        },
    },
    {
        method: 'POST',
        path: '/app/create',
        handler({ body }) {
            const item = {
                id: ++appSeed,
                appName: body?.appName || '未命名应用',
                appCode: body?.appCode || `APP${Date.now().toString().slice(-8)}`,
                appId: body?.appId || String(1000000 + appSeed),
                packageName: body?.packageName || '',
                logoUrl: body?.logoUrl || '',
                companyId: body?.companyId || '0',
                paymentMethod: body?.paymentMethod || 1,
                totalPlatform: 0,
                validPlatform: 0,
                operationTags: [],
                multilingual: body?.multilingual || {},
                createdAt: nowSec(),
            }
            apps.push(item)
            return ok(item)
        },
    },
    {
        method: 'POST',
        path: '/app/update',
        handler({ body }) {
            const target = apps.find(a => String(a.id) === String(body?.id))
            if (target) Object.assign(target, body)
            return ok(target || null)
        },
    },
    {
        method: 'DELETE',
        path: '/app/delete',
        handler({ query }) {
            const idx = apps.findIndex(a => String(a.id) === String(query.id))
            if (idx > -1) apps.splice(idx, 1)
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/app/updateOperationMode',
        handler({ body }) {
            return ok(body || null)
        },
    },
    {
        method: 'POST',
        path: '/app/auditSystemPlatform',
        handler() {
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/app/downloadConfig',
        handler({ query }) {
            return ok({
                appCode: query.appCode || '',
                downloadUrl: '',
                qrCodeUrl: '',
                tips: '（mock）配置下载内容占位',
            })
        },
    },
    {
        method: 'POST',
        path: '/app/saveDownloadConfig',
        handler() {
            return ok(null)
        },
    },
    // ---------- 系统平台 ----------
    {
        method: 'GET',
        path: '/app/getSystemPlatformByApp',
        handler({ query }) {
            return ok(platforms.filter(p => p.appCode === query.appCode))
        },
    },
    {
        method: 'POST',
        path: '/app/listSystemPlatform',
        handler({ body }) {
            const list = platforms.filter(p => !body?.appCode || p.appCode === body.appCode)
            return ok(toPage(list, body || {}))
        },
    },
    {
        method: 'GET',
        path: '/app/getSystemPlatformDetail',
        handler({ query }) {
            return ok(platforms.find(p => String(p.id) === String(query.id)) || null)
        },
    },
    {
        method: 'POST',
        path: '/app/createSystemPlatform',
        handler({ body }) {
            const item = {
                id: ++platformSeed,
                appCode: body?.appCode || '',
                platformType: body?.platformType || 2,
                region: body?.region || 1,
                operationMode: body?.operationMode || 1,
                appId: body?.appId || '',
                packageName: body?.packageName || '',
                status: 1,
                version: body?.version || '1.0.0',
                createdAt: nowSec(),
            }
            platforms.push(item)
            return ok(item)
        },
    },
    {
        method: 'POST',
        path: '/app/updateSystemPlatform',
        handler({ body }) {
            const target = platforms.find(p => String(p.id) === String(body?.id))
            if (target) Object.assign(target, body)
            return ok(target || null)
        },
    },
    {
        method: 'DELETE',
        path: '/app/deleteSystemPlatform',
        handler({ query }) {
            const idx = platforms.findIndex(p => String(p.id) === String(query.id))
            if (idx > -1) platforms.splice(idx, 1)
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/app/submitSystemPlatform',
        handler({ body }) {
            const target = platforms.find(p => String(p.id) === String(body?.id))
            if (target) target.status = 2
            return ok(target || null)
        },
    },
    // ---------- 应用配置：推荐位 ----------
    {
        method: 'GET',
        path: '/recommend/slot/list',
        handler({ query }) {
            const list = recommendSlots.filter(s => !query.appCode || s.appCode === query.appCode)
            return ok({ list })
        },
    },
    {
        method: 'POST',
        path: '/recommend/slot/create',
        handler({ body }) {
            const item = { id: ++slotSeed, createdAt: nowSec(), ...body }
            recommendSlots.push(item)
            return ok(item)
        },
    },
    {
        method: 'POST',
        path: '/recommend/slot/update',
        handler({ body }) {
            const target = recommendSlots.find(s => String(s.id) === String(body?.id))
            if (target) Object.assign(target, body)
            return ok(target || null)
        },
    },
    {
        method: 'DELETE',
        path: '/recommend/slot/delete',
        handler({ query }) {
            const idx = recommendSlots.findIndex(s => String(s.id) === String(query.id))
            if (idx > -1) recommendSlots.splice(idx, 1)
            return ok(null)
        },
    },
    // ---------- 商户号 ----------
    {
        method: 'POST',
        path: '/merchant/list',
        handler({ body }) {
            const list = merchants.filter(m => !body?.companyId || String(m.companyId) === String(body.companyId))
            return ok(toPage(list, body || {}))
        },
    },
    {
        method: 'GET',
        path: '/merchant/getMerchantList',
        handler({ query }) {
            return ok(merchants.filter(m => !query.companyId || String(m.companyId) === String(query.companyId)))
        },
    },
    {
        method: 'GET',
        path: '/merchant/detail',
        handler({ query }) {
            return ok(merchants.find(m => String(m.id) === String(query.id)) || null)
        },
    },
    {
        method: 'POST',
        path: '/merchant/create',
        handler({ body }) {
            const item = { id: ++merchantSeed, status: 1, createdAt: nowSec(), ...body }
            merchants.push(item)
            return ok(item)
        },
    },
    {
        method: 'POST',
        path: '/merchant/update',
        handler({ body }) {
            const target = merchants.find(m => String(m.id) === String(body?.id))
            if (target) Object.assign(target, body)
            return ok(target || null)
        },
    },
    {
        method: 'DELETE',
        path: '/merchant/delete',
        handler({ query }) {
            const idx = merchants.findIndex(m => String(m.id) === String(query.id))
            if (idx > -1) merchants.splice(idx, 1)
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/merchant/getPlatformMerchantList',
        handler() {
            return ok([{ companyId: '0', companyName: '平台', merchants }])
        },
    },
    {
        method: 'GET',
        path: '/merchant/referencedApps',
        handler() {
            return ok([])
        },
    },
]
