// 核心 mock：登录 / 用户信息 / 菜单 / 企业信息 / 品牌 / 公告 / 老平台登录
// 身份切换：登录账号以 ent / enterprise 开头 → 企业管理员，其余 → 平台超级管理员
import { ok, nowSec, flexibleData } from '../response.js'
import { buildMenuTree } from '../menu.js'

const IDENTITY_KEY = 'mock-identity'

export function getMockIdentity() {
    try {
        return localStorage.getItem(IDENTITY_KEY) || 'platform'
    } catch {
        return 'platform'
    }
}

function setMockIdentity(identity) {
    try {
        localStorage.setItem(IDENTITY_KEY, identity)
    } catch { /* ignore */ }
}

const PLATFORM_USER = {
    id: 1,
    userId: 1,
    username: 'admin',
    name: '平台管理员',
    nickname: '平台管理员',
    avatar: '',
    companyId: '0',
    deptId: '0',
    accountLevel: 1,
    roleNames: ['超级管理员'],
    companyName: '鹤梦云生态平台',
    phone: '13800000000',
    email: 'admin@mock.local',
}

const ENTERPRISE_USER = {
    id: 2,
    userId: 2,
    username: 'ent_admin',
    name: '企业管理员',
    nickname: '企业管理员',
    avatar: '',
    companyId: '1001',
    deptId: '1001',
    accountLevel: 2,
    roleNames: ['企业管理员'],
    companyName: '示例智能科技有限公司',
    phone: '13900000000',
    email: 'ent@mock.local',
}

function currentUser() {
    return getMockIdentity() === 'enterprise' ? ENTERPRISE_USER : PLATFORM_USER
}

const PLATFORM_COMPANY = {
    id: '0',
    companyId: '0',
    name: '鹤梦云生态平台',
    status: 2,
    serviceStatus: 1,
    isBalanceAlarm: 0,
    selfInvitationCode: '',
    createdAt: nowSec() - 86400 * 300,
    registerTime: nowSec() - 86400 * 300,
    auditor: '系统',
    auditTime: nowSec() - 86400 * 299,
    auditBy: '系统',
}

const ENTERPRISE_COMPANY = {
    id: '1001',
    companyId: '1001',
    name: '示例智能科技有限公司',
    status: 2,
    serviceStatus: 1,
    isBalanceAlarm: 0,
    selfInvitationCode: 'DEMO1001',
    createdAt: nowSec() - 86400 * 120,
    registerTime: nowSec() - 86400 * 118,
    auditor: '平台运营',
    auditTime: nowSec() - 86400 * 118,
    auditBy: '平台运营',
}

const DEFAULT_BRAND = {
    isDefault: true,
    brandCode: '',
    faviconUrl: '',
    loginLogoUrl: '',
    bannerUrl: '',
    headerLogoUrl: '',
    browserTitle: '',
    loginBrandName: '',
    heroTitle: '',
    heroHighlight: '',
    heroSubtitle: '',
    headerTitle: '',
    isEnabled: false,
    companyName: '',
}

export const coreHandlers = [
    // ---------- 登录 ----------
    {
        method: 'POST',
        path: '/user/login',
        handler({ body }) {
            const username = String(body?.username || '')
            const identity = /^ent(erprise)?/i.test(username) ? 'enterprise' : 'platform'
            setMockIdentity(identity)
            const user = identity === 'enterprise' ? ENTERPRISE_USER : PLATFORM_USER
            return ok({ token: `mock-token-${identity}`, access_token: `mock-token-${identity}`, userInfo: user })
        },
    },
    {
        method: 'POST',
        path: '/auth/login',
        handler({ body }) {
            const username = String(body?.username || '')
            const identity = /^ent(erprise)?/i.test(username) ? 'enterprise' : 'platform'
            setMockIdentity(identity)
            return ok({ token: `mock-token-${identity}`, access_token: `mock-token-${identity}` })
        },
    },
    {
        method: 'POST',
        path: '/user/logout',
        handler() {
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/user/refreshToken',
        handler() {
            return ok({ token: 'mock-token', access_token: 'mock-token' })
        },
    },
    {
        method: 'POST',
        path: '/auth/refresh',
        handler() {
            return ok({ token: 'mock-token', access_token: 'mock-token' })
        },
    },
    // ---------- 验证码 / 注册 / 重置密码 ----------
    {
        method: 'POST',
        path: '/user/sendCode',
        handler() {
            return ok(null, '验证码已发送（mock 固定为 123456）')
        },
    },
    {
        method: 'POST',
        path: '/user/resetPassword',
        handler() {
            return ok(null, '密码重置成功（mock）')
        },
    },
    {
        method: 'POST',
        path: '/user/register',
        handler() {
            return ok(null, '注册成功（mock）')
        },
    },
    // ---------- 用户信息 ----------
    {
        method: 'GET',
        path: '/user/info',
        handler() {
            return ok(currentUser())
        },
    },
    // ---------- 菜单 ----------
    {
        method: 'GET',
        path: '/menu/list',
        handler() {
            return ok(buildMenuTree({ platform: getMockIdentity() !== 'enterprise' }))
        },
    },
    {
        method: 'GET',
        path: '/menu/tree',
        handler() {
            return ok(buildMenuTree({ platform: getMockIdentity() !== 'enterprise' }))
        },
    },
    // ---------- 企业信息 ----------
    {
        method: 'GET',
        path: '/company/detail',
        handler() {
            return ok(getMockIdentity() === 'enterprise' ? ENTERPRISE_COMPANY : PLATFORM_COMPANY)
        },
    },
    // ---------- 品牌 ----------
    {
        method: 'GET',
        path: '/company/brand/get',
        handler() {
            return ok({ ...DEFAULT_BRAND })
        },
    },
    {
        method: 'GET',
        path: '/public/brand',
        handler() {
            return ok({ ...DEFAULT_BRAND })
        },
    },
    // ---------- 更新日志（顶部字幕） ----------
    {
        method: 'POST',
        path: '/announcement/list',
        handler() {
            return ok({ list: [], page: { totalCount: 0 } })
        },
    },
    {
        method: 'POST',
        path: '/announcement/unreadCount',
        handler() {
            return ok(0)
        },
    },
    {
        method: 'POST',
        path: '/announcement/markRead',
        handler() {
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/announcement/markAllRead',
        handler() {
            return ok(null)
        },
    },
    // ---------- 看板（平台首页 /dashboard） ----------
    {
        method: 'GET',
        path: '/dashboard',
        handler() {
            const vo = () => ({ current: 0, last: 0, yoyRate: 0, compare: 0 })
            const amount = () => ({ cny: vo(), usd: vo() })
            return ok({
                accounting: {
                    appRevenue: amount(),
                    profitIncome: amount(),
                    platformFee: amount(),
                    profitExpense: amount(),
                    platformExpense: amount(),
                    fourGRevenue: amount(),
                    adRevenue: amount(),
                },
                appOperation: {
                    totalUsers: 0,
                    yesterdayActive: 0,
                    yesterdayNew: 0,
                    orderGiftCount: 0,
                    orderCount: { today: vo(), yesterday: vo() },
                    orderAmount: { todayCny: vo(), todayUsd: vo() },
                    funnel: [],
                    activityTrend: [],
                    orderRevenueTrend: [],
                    userPayTrend: [],
                },
                device: {
                    licenseTotal: 0,
                    producedCount: 0,
                    activeCount: 0,
                    activationRate: 0,
                    bindCount: 0,
                    bindRate: 0,
                    onlineCount: 0,
                    retentionRate: 0,
                    onlineTrend7Days: [],
                },
            })
        },
    },
    // ---------- 公共：地区 / 国家列表（设备、产品等下拉依赖数组） ----------
    {
        method: 'GET',
        path: '/common/regionNode',
        handler() {
            return ok([
                { id: 1, regionCode: 'CN', name: '中国', children: [] },
                { id: 2, regionCode: 'US', name: '美国', children: [] },
                { id: 3, regionCode: 'EU', name: '欧洲', children: [] },
            ])
        },
    },
    {
        method: 'GET',
        path: '/common/country/list',
        handler() {
            return ok([
                { code: 'CN', name: '中国', dialCode: '+86' },
                { code: 'US', name: '美国', dialCode: '+1' },
            ])
        },
    },
    {
        method: 'GET',
        path: '/common/country/areaGroupTree',
        handler() {
            return ok(flexibleData([]))
        },
    },
    // ---------- 老平台（legacy-login） ----------
    {
        method: 'GET',
        path: '/system/user/getInfo',
        legacy: true,
        handler() {
            const user = currentUser()
            return {
                code: 0,
                msg: 'ok',
                user: {
                    avatar: '',
                    userName: user.name,
                    deptCode: '',
                    deptId: user.deptId,
                },
                roles: ['ROLE_ADMIN'],
                permissions: [],
                data: {
                    avatar: '',
                    userName: user.name,
                    deptCode: '',
                    deptId: user.deptId,
                },
            }
        },
    },
    {
        method: 'POST',
        path: '/auth/login',
        legacy: true,
        handler() {
            return ok({ token: 'mock-legacy-token', access_token: 'mock-legacy-token' })
        },
    },
    {
        method: 'DELETE',
        path: '/auth/logout',
        legacy: true,
        handler() {
            return ok(null)
        },
    },
    {
        method: 'POST',
        path: '/auth/refresh',
        legacy: true,
        handler() {
            return ok({ token: 'mock-legacy-token', access_token: 'mock-legacy-token' })
        },
    },
]
