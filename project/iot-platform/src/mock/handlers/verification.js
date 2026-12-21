// 重点模块 mock：验证码平台统一管理
// 覆盖：平台/企业通道管理、默认规则、应用验证码配置（通道优先级 + 场景）、发送记录/统计/详情
// 数据为内存数据，增删改在当前会话生效；刷新页面重置
import { ok, fail, toPage, nowSec } from '../response.js'
import { getMockIdentity } from './core.js'

let channelSeed = 100
let logSeed = 1000
let scenarioSeed = 1

// ---------- 应用元信息（与 applicationService mock 中的应用保持一致） ----------
const APP_META = {
    APP20260001: { appCode: 'APP20260001', appName: 'SeeMoCam', companyId: '1001', companyName: '示例智能科技有限公司' },
    APP20260002: { appCode: 'APP20260002', appName: '智能看护', companyId: '1001', companyName: '示例智能科技有限公司' },
    APP20260003: { appCode: 'APP20260003', appName: 'OtherCam', companyId: '2002', companyName: '另一家企业有限公司' },
}

// ---------- 通道数据 ----------
const channels = [
    {
        id: 1, scope: 'platform', companyId: '0', companyName: '平台',
        type: 'email', provider: 'sendgrid', name: '平台邮件-SendGrid', region: 'overseas',
        senderName: '鹤梦云', senderAddress: 'no-reply@hemengyun.com', smsSign: '', senderNumber: '',
        templateId: 'd-verify-code-sendgrid', hasCredential: true, status: 1,
        remark: '平台主邮件通道', createdAt: nowSec() - 86400 * 80, updatedAt: nowSec() - 86400 * 3,
    },
    {
        id: 2, scope: 'platform', companyId: '0', companyName: '平台',
        type: 'email', provider: 'aws_ses', name: '平台邮件-AWS SES（备用）', region: 'overseas',
        senderName: '鹤梦云', senderAddress: 'no-reply@hemengyun.com', smsSign: '', senderNumber: '',
        templateId: 'VerifyCodeTemplate', hasCredential: true, status: 0,
        remark: '备用邮件通道，未启用', createdAt: nowSec() - 86400 * 60, updatedAt: nowSec() - 86400 * 20,
    },
    {
        id: 3, scope: 'platform', companyId: '0', companyName: '平台',
        type: 'sms', provider: 'aliyun_sms', name: '平台短信-阿里云', region: 'domestic',
        senderName: '', senderAddress: '', smsSign: '鹤梦云', senderNumber: '',
        templateId: 'SMS_202600001', hasCredential: true, status: 1,
        remark: '国内主短信通道', createdAt: nowSec() - 86400 * 75, updatedAt: nowSec() - 86400 * 2,
    },
    {
        id: 4, scope: 'platform', companyId: '0', companyName: '平台',
        type: 'sms', provider: 'tencent_sms', name: '平台短信-腾讯云（备用）', region: 'domestic',
        senderName: '', senderAddress: '', smsSign: '鹤梦云', senderNumber: '',
        templateId: 'SMS_300001', hasCredential: true, status: 1,
        remark: '国内备用短信通道', createdAt: nowSec() - 86400 * 70, updatedAt: nowSec() - 86400 * 6,
    },
    {
        id: 5, scope: 'platform', companyId: '0', companyName: '平台',
        type: 'whatsapp', provider: 'meta_whatsapp', name: '平台WhatsApp-Meta', region: 'overseas',
        senderName: '', senderAddress: '', smsSign: '', senderNumber: '+1 555 0100',
        templateId: 'verify_code_v1', hasCredential: true, status: 1,
        remark: '海外 WhatsApp 主通道', createdAt: nowSec() - 86400 * 50, updatedAt: nowSec() - 86400 * 4,
    },
    {
        id: 6, scope: 'platform', companyId: '0', companyName: '平台',
        type: 'whatsapp', provider: 'twilio_whatsapp', name: '平台WhatsApp-Twilio（备用）', region: 'overseas',
        senderName: '', senderAddress: '', smsSign: '', senderNumber: '+1 555 0199',
        templateId: 'HX_VERIFY_CODE', hasCredential: true, status: 0,
        remark: '', createdAt: nowSec() - 86400 * 45, updatedAt: nowSec() - 86400 * 15,
    },
    {
        id: 7, scope: 'enterprise', companyId: '1001', companyName: '示例智能科技有限公司',
        type: 'email', provider: 'sendgrid', name: '示例科技企业邮件-SendGrid', region: 'overseas',
        senderName: 'SeeMoCam', senderAddress: 'no-reply@seem.example.com', smsSign: '', senderNumber: '',
        templateId: 'd-seem-verify', hasCredential: true, status: 1,
        remark: '企业自有邮件通道', createdAt: nowSec() - 86400 * 30, updatedAt: nowSec() - 86400 * 1,
    },
    {
        id: 8, scope: 'enterprise', companyId: '1001', companyName: '示例智能科技有限公司',
        type: 'sms', provider: 'aliyun_sms', name: '示例科技企业短信-阿里云', region: 'domestic',
        senderName: '', senderAddress: '', smsSign: 'SeeMoCam', senderNumber: '',
        templateId: 'SMS_202600888', hasCredential: true, status: 1,
        remark: '企业自有短信通道', createdAt: nowSec() - 86400 * 25, updatedAt: nowSec() - 86400 * 1,
    },
]

// ---------- 默认规则（按通道类型分别配置） ----------
const defaultRules = {
    email: { length: 6, expireMinutes: 10, cooldownSeconds: 60, dailyLimit: 10, maxVerifyAttempts: 5 },
    sms: { length: 6, expireMinutes: 5, cooldownSeconds: 60, dailyLimit: 10, maxVerifyAttempts: 5 },
    whatsapp: { length: 6, expireMinutes: 5, cooldownSeconds: 30, dailyLimit: 5, maxVerifyAttempts: 3 },
}
const RULE_RANGES = {
    length: [4, 8], expireMinutes: [1, 30], cooldownSeconds: [30, 300],
    dailyLimit: [1, 20], maxVerifyAttempts: [1, 10],
}

// ---------- 应用验证码配置 ----------
// 场景配置：模板文案（中英文必填，其他选填，未配置语言回退英文）+ 按通道类型的规则覆盖（未覆盖继承平台默认）
const normalizeScenarioRules = (rules) => ({
    email: rules?.email ? { ...rules.email } : null,
    sms: rules?.sms ? { ...rules.sms } : null,
    whatsapp: rules?.whatsapp ? { ...rules.whatsapp } : null,
})
const scenario = (scene, templates, rules = null) => ({
    scene,
    templates,
    rules: normalizeScenarioRules(rules),
    configured: true,
    updatedAt: nowSec() - 86400 * 2,
})

const appConfigs = {
    APP20260001: {
        appCode: 'APP20260001',
        enabledTypes: ['email', 'sms', 'whatsapp'],
        channelPriority: { email: [1], sms: [3, 4], whatsapp: [5] },
        senderInfo: {
            email: { senderName: 'SeeMoCam', senderAddress: 'no-reply@seem.example.com' },
            sms: { smsSign: 'SeeMoCam' },
            whatsapp: { senderNumber: '+1 555 0100' },
        },
        scenarios: {
            register: scenario('register', {
                zh: '您的验证码为 {code}，{minutes} 分钟内有效，请勿泄露给他人。',
                en: 'Your verification code is {code}. It expires in {minutes} minutes.',
            }),
            forgot_password: scenario('forgot_password', {
                zh: '您正在重置密码，验证码为 {code}，{minutes} 分钟内有效。',
                en: 'You are resetting your password. Your code is {code}, valid for {minutes} minutes.',
            }),
            login: { scene: 'login', templates: {}, configured: false, updatedAt: 0 },
        },
    },
    APP20260002: {
        appCode: 'APP20260002',
        enabledTypes: ['email', 'sms'],
        channelPriority: { email: [7], sms: [8], whatsapp: [] },
        senderInfo: {
            email: { senderName: '智能看护', senderAddress: 'no-reply@care.example.com' },
            sms: { smsSign: '智能看护' },
            whatsapp: { senderNumber: '' },
        },
        scenarios: {
            register: scenario('register', {
                zh: '【智能看护】验证码 {code}，{minutes} 分钟内有效。',
                en: '[SmartCare] Your verification code is {code}, valid for {minutes} minutes.',
            }),
            forgot_password: scenario('forgot_password', {
                zh: '【智能看护】验证码 {code}，{minutes} 分钟内有效。',
                en: '[SmartCare] Your verification code is {code}, valid for {minutes} minutes.',
            }, { sms: { length: 6, expireMinutes: 10, cooldownSeconds: 60, dailyLimit: 10, maxVerifyAttempts: 5 } }),
            login: { scene: 'login', templates: {}, configured: false, updatedAt: 0 },
        },
    },
}

// ---------- 发送记录 ----------
const sceneLabels = { register: '注册', forgot_password: '忘记密码', login: '登录', test: '测试发送' }
const channelById = (id) => channels.find(c => String(c.id) === String(id))

function buildLogs() {
    const list = []
    const now = nowSec()
    const base = [
        { appCode: 'APP20260001', scene: 'register', channelId: 1, type: 'email', target: 'alice@example.com', lang: 'zh', status: 'success', latency: 320, receipt: 'req-8f2a1c', isTest: false },
        { appCode: 'APP20260001', scene: 'forgot_password', channelId: 3, type: 'sms', target: '+86 13800001234', lang: 'zh', status: 'success', latency: 410, receipt: 'biz-77aa01', isTest: false },
        { appCode: 'APP20260001', scene: 'register', channelId: 1, type: 'email', target: 'bob@example.com', lang: 'en', status: 'fail', failReason: '供应商模板未审核通过', errorCode: 'SG_TEMPLATE_NOT_FOUND', latency: 188, receipt: '', isTest: false },
        { appCode: 'APP20260001', scene: 'forgot_password', channelId: 3, type: 'sms', target: '+86 13900004567', lang: 'zh', status: 'fail', failReason: '供应商余额不足', errorCode: 'ALIYUN_ISV_BALANCE', latency: 512, receipt: '', isTest: false, degradeChain: [
            { channelName: '平台短信-阿里云', supplier: '阿里云短信', region: 'domestic', result: 'fail', reason: '供应商余额不足' },
            { channelName: '平台短信-腾讯云（备用）', supplier: '腾讯云短信', region: 'domestic', result: 'success' },
        ] },
        { appCode: 'APP20260001', scene: 'forgot_password', channelId: 5, type: 'whatsapp', target: '+1 4150001234', lang: 'en', status: 'success', latency: 620, receipt: 'wamid.HBgM', isTest: false },
        { appCode: 'APP20260002', scene: 'register', channelId: 7, type: 'email', target: 'carol@example.com', lang: 'zh', status: 'success', latency: 290, receipt: 'req-3c4d5e', isTest: false },
        { appCode: 'APP20260002', scene: 'forgot_password', channelId: 8, type: 'sms', target: '+86 13700007890', lang: 'zh', status: 'success', latency: 360, receipt: 'biz-88bb02', isTest: false },
        { appCode: 'APP20260002', scene: 'register', channelId: 7, type: 'email', target: 'dave@example.com', lang: 'zh', status: 'fail', failReason: '目标邮箱被退信（Hard Bounce）', errorCode: 'SG_BOUNCE', latency: 450, receipt: '', isTest: false },
        { appCode: 'APP20260001', scene: 'test', channelId: 1, type: 'email', target: 'ops@hemengyun.com', lang: 'zh', status: 'success', latency: 267, receipt: 'test-9a1b', isTest: true },
        { appCode: 'APP20260001', scene: 'test', channelId: 3, type: 'sms', target: '+86 13800009999', lang: 'zh', status: 'fail', failReason: '短信签名未报备', errorCode: 'ALIYUN_SIGN_NOT_AUDITED', latency: 230, receipt: '', isTest: true },
    ]
    base.forEach((item, idx) => {
        const ch = channelById(item.channelId) || {}
        const app = APP_META[item.appCode] || {}
        // 分散到近 7 天
        const time = now - (idx % 7) * 86400 - (idx * 977) % 3600 - 120
        list.push({
            id: ++logSeed,
            time,
            appCode: item.appCode,
            appName: app.appName || '',
            companyId: app.companyId || '',
            scene: item.scene,
            sceneLabel: sceneLabels[item.scene] || item.scene,
            channelType: item.type,
            channelId: item.channelId,
            channelName: ch.name || '',
            supplier: ch.provider || '',
            region: ch.region || '',
            owner: ch.scope || 'platform',
            ownerName: ch.companyId === '0' ? '平台' : (ch.companyName || ''),
            target: maskTarget(item.target),
            rawTarget: item.target,
            language: item.lang,
            status: item.status,
            failReason: item.failReason || '',
            errorCode: item.errorCode || '',
            latency: item.latency,
            receipt: item.receipt || '',
            isTest: !!item.isTest,
            degradeChain: item.degradeChain || [],
            codeLength: (defaultRules[ch.type] || defaultRules.email).length,
            expireMinutes: (defaultRules[ch.type] || defaultRules.email).expireMinutes,
            requestId: `req_${String(now - idx).slice(-8)}_${idx}`,
        })
    })
    return list
}

function maskTarget(target) {
    if (!target) return '—'
    if (target.includes('@')) {
        const [name, domain] = target.split('@')
        return `${name.slice(0, 1)}${'*'.repeat(Math.max(1, Math.min(3, name.length - 1)))}@${domain}`
    }
    const digits = target.replace(/\D/g, '')
    return `${target.startsWith('+') ? '+' : ''}${digits.slice(0, 2)}****${digits.slice(-4)}`
}

const logs = buildLogs()

// ---------- 工具函数 ----------
const getRole = () => getMockIdentity() // 'platform' | 'enterprise'
const isEnterprise = () => getRole() === 'enterprise'

function referencedAppsOf(channelId) {
    const ch = channelById(channelId)
    if (!ch) return []
    const result = []
    for (const [appCode, cfg] of Object.entries(appConfigs)) {
        const ids = cfg.channelPriority?.[ch.type] || []
        if (ids.map(String).includes(String(channelId))) {
            const meta = APP_META[appCode] || {}
            result.push({ appCode, appName: meta.appName || appCode, companyId: meta.companyId || '' })
        }
    }
    return result
}

const QUOTA_PROVIDERS = ['aliyun_sms', 'tencent_sms', 'meta_whatsapp', 'twilio_whatsapp']
function quotaOf(ch) {
    return QUOTA_PROVIDERS.includes(ch.provider)
        ? { supported: true, remaining: 8640 + ch.id * 37, total: 10000 }
        : { supported: false, remaining: null, total: null }
}

function publicChannel(ch) {
    return { ...ch, referencedCount: referencedAppsOf(ch.id).length, quota: quotaOf(ch) }
}

function checkChannelForm(body, excludeId) {
    if (!body?.type || !['email', 'sms', 'whatsapp'].includes(body.type)) return '请选择通道类型'
    if (!body?.provider) return '请选择供应商'
    if (!body?.name?.trim()) return '请输入通道名称'
    if (body.name.trim().length > 50) return '通道名称不能超过 50 个字符'
    if (!['domestic', 'overseas'].includes(body.region)) return '请选择区域标签'
    if (!body?.templateId?.trim()) return '请输入供应商模板编号'
    if ((body?.remark || '').length > 200) return '备注不能超过 200 个字符'
    const scope = body.scope || (isEnterprise() ? 'enterprise' : 'platform')
    const companyId = scope === 'enterprise' ? String(body.companyId || (isEnterprise() ? '1001' : '')) : '0'
    const dup = channels.find(c =>
        c.id !== excludeId &&
        c.scope === scope &&
        c.type === body.type &&
        c.name.trim().toLowerCase() === body.name.trim().toLowerCase() &&
        (scope === 'platform' || String(c.companyId) === companyId)
    )
    if (dup) return '通道名称已存在'
    return ''
}

function appConfigOf(appCode) {
    const meta = APP_META[appCode]
    const cfg = appConfigs[appCode]
    if (!meta || !cfg) return null
    return {
        appCode,
        appName: meta.appName,
        companyId: meta.companyId,
        companyName: meta.companyName,
        enabledTypes: [...(cfg.enabledTypes || [])],
        channelPriority: cfg.channelPriority,
        senderInfo: {
            email: { senderName: '', senderAddress: '', ...(cfg.senderInfo?.email || {}) },
            sms: { smsSign: '', ...(cfg.senderInfo?.sms || {}) },
            whatsapp: { senderNumber: '', ...(cfg.senderInfo?.whatsapp || {}) },
        },
        scenarios: ['register', 'forgot_password', 'login'].map(scene => {
            const s = cfg.scenarios[scene] || { scene, templates: {}, rules: null, configured: false, updatedAt: 0 }
            return {
                scene,
                templates: s.templates || {},
                rules: normalizeScenarioRules(s.rules),
                configured: !!s.configured,
                updatedAt: s.updatedAt || 0,
            }
        }),
    }
}

function filterLogs(query = {}) {
    let list = [...logs]
    if (isEnterprise()) {
        list = list.filter(l => APP_META[l.appCode]?.companyId === '1001')
    }
    let dateRange = query.dateRange
    if (typeof dateRange === 'string') {
        try { dateRange = JSON.parse(dateRange) } catch { dateRange = [dateRange] }
    }
    if (Array.isArray(dateRange) && dateRange.length === 2) {
        const [start, end] = dateRange
        const toDay = (sec) => {
            const d = new Date(sec * 1000)
            const p = (n) => String(n).padStart(2, '0')
            return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
        }
        list = list.filter(l => {
            const day = toDay(l.time)
            return (!start || day >= start) && (!end || day <= end)
        })
    }
    if (query.appCode) list = list.filter(l => l.appCode === query.appCode)
    if (query.scene) list = list.filter(l => l.scene === query.scene)
    if (query.channelType) list = list.filter(l => l.channelType === query.channelType)
    if (query.channelName) list = list.filter(l => (l.channelName || '').toLowerCase().includes(String(query.channelName).toLowerCase()))
    if (query.status) list = list.filter(l => l.status === query.status)
    if (query.target) {
        const kw = String(query.target).toLowerCase()
        list = list.filter(l => (l.rawTarget || '').toLowerCase().includes(kw) || (l.target || '').toLowerCase().includes(kw))
    }
    return list.sort((a, b) => b.time - a.time)
}

export const verificationHandlers = [
    // ---------- 通道列表 ----------
    {
        method: 'GET',
        path: '/verification/channel/list',
        handler({ query }) {
            const scope = query.scope || 'platform'
            const page = Number(query.page) || 1
            const pageSize = Number(query.pageSize) || 10
            let list = channels.filter(c => c.scope === scope)
            if (scope === 'enterprise') {
                // 企业身份：只能看到本企业通道；平台管理员可看全部企业通道并可按企业筛选
                if (isEnterprise()) {
                    list = list.filter(c => String(c.companyId) === '1001')
                } else if (query.companyName) {
                    list = list.filter(c => c.companyName.includes(query.companyName))
                }
            }
            if (query.type) list = list.filter(c => c.type === query.type)
            if (query.region) list = list.filter(c => c.region === query.region)
            if (query.status !== undefined && query.status !== '' && query.status !== null) list = list.filter(c => String(c.status) === String(query.status))
            if (query.keyword) list = list.filter(c => c.name.toLowerCase().includes(String(query.keyword).toLowerCase()))
            const sorted = list.sort((a, b) => b.updatedAt - a.updatedAt).map(publicChannel)
            const start = (page - 1) * pageSize
            const pageList = sorted.slice(start, start + pageSize)
            return ok({ list: pageList, page: { totalCount: sorted.length, page, pageSize } })
        },
    },
    {
        method: 'POST',
        path: '/verification/channel/create',
        handler({ body }) {
            const scope = isEnterprise() ? 'enterprise' : (body.scope || 'platform')
            const payload = { ...body, scope, companyId: scope === 'enterprise' ? String(body.companyId || (isEnterprise() ? '1001' : '')) : '0' }
            const err = checkChannelForm(payload, null)
            if (err) return fail(err, 40001)
            const companyName = scope === 'enterprise'
                ? (payload.companyName || (String(payload.companyId) === '1001' ? '示例智能科技有限公司' : '企业'))
                : '平台'
            const item = {
                id: ++channelSeed,
                scope,
                companyId: payload.companyId,
                companyName,
                type: payload.type,
                provider: payload.provider,
                name: payload.name.trim(),
                region: payload.region,
                senderName: payload.senderName || '',
                senderAddress: payload.senderAddress || '',
                smsSign: payload.smsSign || '',
                senderNumber: payload.senderNumber || '',
                templateId: payload.templateId,
                hasCredential: !!(payload.credentials && Object.values(payload.credentials).some(v => v)),
                status: payload.status === 1 || payload.status === true ? 1 : 0,
                remark: payload.remark || '',
                createdAt: nowSec(),
                updatedAt: nowSec(),
            }
            channels.push(item)
            return ok(publicChannel(item))
        },
    },
    {
        method: 'POST',
        path: '/verification/channel/update',
        handler({ body }) {
            const target = channelById(body?.id)
            if (!target) return fail('通道不存在', 40004)
            if (isEnterprise() && (target.scope !== 'enterprise' || String(target.companyId) !== '1001')) {
                return fail('无操作权限', 403)
            }
            const payload = { ...target, ...body, scope: target.scope, companyId: target.companyId, type: target.type }
            const err = checkChannelForm(payload, target.id)
            if (err) return fail(err, 40001)
            const credentials = body.credentials || {}
            const hasNewCredential = Object.values(credentials).some(v => v)
            Object.assign(target, {
                provider: body.provider ?? target.provider,
                name: body.name?.trim() ?? target.name,
                region: body.region ?? target.region,
                senderName: body.senderName ?? target.senderName,
                senderAddress: body.senderAddress ?? target.senderAddress,
                smsSign: body.smsSign ?? target.smsSign,
                senderNumber: body.senderNumber ?? target.senderNumber,
                templateId: body.templateId ?? target.templateId,
                status: body.status === 1 || body.status === true ? 1 : 0,
                remark: body.remark ?? target.remark,
                hasCredential: hasNewCredential || target.hasCredential,
                updatedAt: nowSec(),
            })
            return ok(publicChannel(target))
        },
    },
    {
        method: 'POST',
        path: '/verification/channel/toggleStatus',
        handler({ body }) {
            const target = channelById(body?.id)
            if (!target) return fail('通道不存在', 40004)
            if (isEnterprise() && (target.scope !== 'enterprise' || String(target.companyId) !== '1001')) {
                return fail('无操作权限', 403)
            }
            target.status = Number(body.status) === 1 ? 1 : 0
            target.updatedAt = nowSec()
            return ok(publicChannel(target))
        },
    },
    {
        method: 'POST',
        path: '/verification/channel/delete',
        handler({ body }) {
            const idx = channels.findIndex(c => String(c.id) === String(body?.id))
            if (idx < 0) return fail('通道不存在', 40004)
            const target = channels[idx]
            if (isEnterprise() && (target.scope !== 'enterprise' || String(target.companyId) !== '1001')) {
                return fail('无操作权限', 403)
            }
            const refs = referencedAppsOf(target.id)
            if (refs.length > 0) {
                return fail(`该通道已被 ${refs.length} 个应用引用，请先在对应应用的验证码配置中解除引用`, 40003)
            }
            channels.splice(idx, 1)
            return ok(null)
        },
    },
    {
        method: 'GET',
        path: '/verification/channel/referencedApps',
        handler({ query }) {
            return ok(referencedAppsOf(query.id))
        },
    },
    {
        method: 'POST',
        path: '/verification/channel/testSend',
        handler({ body }) {
            const target = channelById(body?.id)
            if (!target) return fail('通道不存在', 40004)
            const isEmail = target.type === 'email'
            const rawTarget = String(body?.target || '').trim()
            if (!rawTarget) return fail(isEmail ? '请输入接收邮箱' : '请输入接收手机号', 40001)
            if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawTarget)) return fail('邮箱格式不正确', 40001)
            const willFail = /fail/i.test(rawTarget)
            const failReasons = {
                email: '模板未审核通过（Template not approved）',
                sms: '短信签名未报备（Sign not audited）',
                whatsapp: '模板未审核通过（Template not approved）',
            }
            const latency = 180 + Math.floor(Math.random() * 300)
            const success = !willFail
            const receipt = success ? `mock-${Date.now().toString(36)}` : ''
            const failReason = willFail ? failReasons[target.type] : ''
            // 写入一条测试发送记录
            const app = Object.values(APP_META).find(a => a.companyId === target.companyId) || APP_META.APP20260001
            logs.push({
                id: ++logSeed,
                time: nowSec(),
                appCode: app.appCode,
                appName: app.appName,
                companyId: app.companyId,
                scene: 'test',
                sceneLabel: sceneLabels.test,
                channelType: target.type,
                channelId: target.id,
                channelName: target.name,
                supplier: target.provider,
                region: target.region,
                owner: target.scope,
                ownerName: target.companyId === '0' ? '平台' : target.companyName,
                target: maskTarget(rawTarget),
                rawTarget,
                language: 'zh',
                status: success ? 'success' : 'fail',
                failReason,
                errorCode: success ? '' : 'MOCK_PROVIDER_ERROR',
                latency,
                receipt,
                isTest: true,
                degradeChain: [],
                codeLength: (defaultRules[target.type] || defaultRules.email).length,
                expireMinutes: (defaultRules[target.type] || defaultRules.email).expireMinutes,
                requestId: `req_test_${Date.now()}`,
            })
            return ok({ success, failReason, receipt, latency })
        },
    },
    // ---------- 默认规则（按通道类型分别配置） ----------
    {
        method: 'GET',
        path: '/verification/rule/default',
        handler() {
            return ok({
                email: { ...defaultRules.email },
                sms: { ...defaultRules.sms },
                whatsapp: { ...defaultRules.whatsapp },
            })
        },
    },
    {
        method: 'POST',
        path: '/verification/rule/default/save',
        handler({ body }) {
            if (isEnterprise()) return fail('无操作权限', 403)
            for (const type of ['email', 'sms', 'whatsapp']) {
                const rule = body?.[type]
                if (!rule || typeof rule !== 'object') return fail('规则参数缺失', 40001)
                for (const [key, [min, max]] of Object.entries(RULE_RANGES)) {
                    const v = Number(rule[key])
                    if (Number.isNaN(v) || v < min || v > max) return fail('规则参数超出允许范围', 40001)
                }
            }
            for (const type of ['email', 'sms', 'whatsapp']) {
                const rule = body[type]
                Object.assign(defaultRules[type], {
                    length: Number(rule.length),
                    expireMinutes: Number(rule.expireMinutes),
                    cooldownSeconds: Number(rule.cooldownSeconds),
                    dailyLimit: Number(rule.dailyLimit),
                    maxVerifyAttempts: Number(rule.maxVerifyAttempts),
                })
            }
            return ok({
                email: { ...defaultRules.email },
                sms: { ...defaultRules.sms },
                whatsapp: { ...defaultRules.whatsapp },
            })
        },
    },

    // ---------- 应用级验证码配置 ----------
    {
        method: 'GET',
        path: '/verification/app/availableChannels',
        handler({ query }) {
            const meta = APP_META[query.appCode]
            if (!meta) return ok([])
            if (isEnterprise() && meta.companyId !== '1001') return fail('无操作权限', 403)
            // 平台通道 + 该应用所属企业的企业通道（含停用通道，前端置灰展示）
            const list = channels.filter(c =>
                c.scope === 'platform' || (c.scope === 'enterprise' && String(c.companyId) === String(meta.companyId))
            )
            return ok(list.map(publicChannel))
        },
    },
    {
        method: 'GET',
        path: '/verification/app/config',
        handler({ query }) {
            const cfg = appConfigOf(query.appCode)
            if (!cfg) return fail('应用不存在', 40004)
            if (isEnterprise() && cfg.companyId !== '1001') return fail('无操作权限', 403)
            return ok(cfg)
        },
    },
    {
        method: 'POST',
        path: '/verification/app/config/save',
        handler({ body }) {
            const appCode = body?.appCode
            const cfg = appConfigs[appCode]
            const meta = APP_META[appCode]
            if (!cfg || !meta) return fail('应用不存在', 40004)
            if (isEnterprise() && meta.companyId !== '1001') return fail('无操作权限', 403)
            const priority = body?.channelPriority || {}
            const enabledTypes = (Array.isArray(body?.enabledTypes) ? body.enabledTypes : [])
                .filter(t => ['email', 'sms', 'whatsapp'].includes(t))
            const next = { email: [], sms: [], whatsapp: [] }
            for (const type of ['email', 'sms', 'whatsapp']) {
                const ids = Array.isArray(priority[type]) ? priority[type] : []
                const typeEnabled = enabledTypes.includes(type)
                if (typeEnabled && ids.length === 0) {
                    return fail(`请为已启用的【${type}】类型至少选择一个通道`, 40001)
                }
                if (!typeEnabled && ids.length > 0) {
                    return fail(`请先启用【${type}】通道类型再选择通道`, 40001)
                }
                if (ids.length > 10) return fail('每个通道类型最多启用 10 个通道', 40001)
                for (const id of ids) {
                    const ch = channelById(id)
                    if (!ch) return fail('所选通道不存在', 40002)
                    if (ch.scope === 'enterprise' && String(ch.companyId) !== String(meta.companyId)) {
                        return fail('企业通道仅可用于本企业应用', 403)
                    }
                    if (ch.type !== type) return fail('通道类型不匹配', 40001)
                    if (Number(ch.status) !== 1) return fail(`【${ch.name}】通道已停用，请取消勾选或替换为其他通道`, 40002)
                    next[type].push(ch.id)
                }
            }
            cfg.enabledTypes = enabledTypes
            cfg.channelPriority = next
            return ok({ appCode, enabledTypes, channelPriority: next })
        },
    },
    {
        method: 'POST',
        path: '/verification/app/sender/save',
        handler({ body }) {
            const appCode = body?.appCode
            const cfg = appConfigs[appCode]
            const meta = APP_META[appCode]
            if (!cfg || !meta) return fail('应用不存在', 40004)
            if (isEnterprise() && meta.companyId !== '1001') return fail('无操作权限', 403)
            const info = body?.senderInfo || {}
            const enabledTypes = cfg.enabledTypes || []
            const next = {
                email: { senderName: '', senderAddress: '' },
                sms: { smsSign: '' },
                whatsapp: { senderNumber: '' },
            }
            if (enabledTypes.includes('email')) {
                const em = info.email || {}
                const senderName = String(em.senderName || '').trim()
                const senderAddress = String(em.senderAddress || '').trim()
                if (!senderName) return fail('请输入发件人名称', 40001)
                if (!senderAddress) return fail('请输入发件人邮箱', 40001)
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderAddress)) return fail('发件人邮箱格式不正确', 40001)
                next.email = { senderName, senderAddress }
            }
            if (enabledTypes.includes('sms')) {
                const sign = String(info.sms?.smsSign || '').trim()
                if (!sign) return fail('请输入短信签名', 40001)
                next.sms = { smsSign: sign }
            }
            if (enabledTypes.includes('whatsapp')) {
                const num = String(info.whatsapp?.senderNumber || '').trim()
                if (!num) return fail('请输入发送号码', 40001)
                next.whatsapp = { senderNumber: num }
            }
            cfg.senderInfo = next
            return ok({ appCode, senderInfo: next })
        },
    },
    {
        method: 'POST',
        path: '/verification/app/scenario/save',
        handler({ body }) {
            const appCode = body?.appCode
            const sc = body?.scenario
            const cfg = appConfigs[appCode]
            const meta = APP_META[appCode]
            if (!cfg || !meta) return fail('应用不存在', 40004)
            if (isEnterprise() && meta.companyId !== '1001') return fail('无操作权限', 403)
            if (!sc?.scene || !['register', 'forgot_password', 'login'].includes(sc.scene)) return fail('场景不存在', 40001)
            const templates = sc.templates || {}
            const supportedVars = ['code', 'minutes', 'appName']
            for (const [lang, label] of [['zh', '中文'], ['en', '英文']]) {
                const text = String(templates[lang] || '').trim()
                if (!text) return fail(`请填写${label}文案`, 40001)
                if (!text.includes('{code}')) return fail(`${label}模板必须包含 {code} 变量`, 40001)
                const vars = [...text.matchAll(/\{([^{}]+)\}/g)].map(m => m[1])
                const bad = vars.find(v => !supportedVars.includes(v))
                if (bad) return fail(`不支持的变量：{${bad}}，可用变量：{code}、{minutes}、{appName}`, 40001)
            }
            // 其他选填语言若填写了也做变量校验
            for (const [lang, text] of Object.entries(templates)) {
                if (['zh', 'en'].includes(lang)) continue
                const t = String(text || '').trim()
                if (!t) continue
                if (!t.includes('{code}')) return fail(`【${lang}】模板必须包含 {code} 变量`, 40001)
                const vars = [...t.matchAll(/\{([^{}]+)\}/g)].map(m => m[1])
                const bad = vars.find(v => !supportedVars.includes(v))
                if (bad) return fail(`不支持的变量：{${bad}}，可用变量：{code}、{minutes}、{appName}`, 40001)
            }
            // 规则覆盖：仅已启用的通道类型可自定义；未启用类型强制继承默认
            const enabledTypes = cfg.enabledTypes || []
            const incomingRules = sc.rules || {}
            const rules = { email: null, sms: null, whatsapp: null }
            for (const type of ['email', 'sms', 'whatsapp']) {
                const rule = incomingRules[type]
                if (rule == null) continue
                if (!enabledTypes.includes(type)) {
                    const typeLabels = { email: '邮件', sms: '短信', whatsapp: 'WhatsApp' }
                    return fail(`【${typeLabels[type]}】通道类型未启用，不能自定义规则`, 40001)
                }
                const normalized = {}
                for (const [key, [min, max]] of Object.entries(RULE_RANGES)) {
                    const v = Number(rule[key])
                    if (Number.isNaN(v) || v < min || v > max) return fail('规则参数超出允许范围', 40001)
                    normalized[key] = v
                }
                rules[type] = normalized
            }
            cfg.scenarios[sc.scene] = {
                scene: sc.scene,
                templates: Object.fromEntries(Object.entries(templates).filter(([, v]) => String(v || '').trim())),
                rules,
                configured: true,
                updatedAt: nowSec(),
            }
            return ok(cfg.scenarios[sc.scene])
        },
    },

    // ---------- 发送记录 ----------
    {
        method: 'POST',
        path: '/verification/log/list',
        handler({ body }) {
            const page = Number(body?.page) || 1
            const pageSize = Number(body?.pageSize) || 10
            const filtered = filterLogs(body || {})
            const start = (page - 1) * pageSize
            return ok({ list: filtered.slice(start, start + pageSize), page: { totalCount: filtered.length, page, pageSize } })
        },
    },
    {
        method: 'GET',
        path: '/verification/log/detail',
        handler({ query }) {
            const item = logs.find(l => String(l.id) === String(query.id))
            if (!item) return fail('记录不存在', 40004)
            if (isEnterprise() && item.companyId !== '1001') return fail('无操作权限', 403)
            return ok(item)
        },
    },
    {
        method: 'GET',
        path: '/verification/log/stats',
        handler({ query }) {
            const filtered = filterLogs(query || {})
            const total = filtered.length
            const successCount = filtered.filter(l => l.status === 'success').length
            const failCount = total - successCount
            const successRate = total > 0 ? Number(((successCount / total) * 100).toFixed(1)) : 0
            return ok({ total, successCount, failCount, successRate })
        },
    },
]
