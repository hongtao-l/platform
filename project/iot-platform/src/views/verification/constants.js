// 验证码平台统一管理 — 枚举/供应商/规则范围等常量
// 平台级通道 / 企业级通道 / 应用级验证码配置 共用

export const CHANNEL_TYPES = [
    { value: 'email', label: '邮件', color: 'blue', icon: 'MailOutlined' },
    { value: 'sms', label: '短信', color: 'cyan', icon: 'MessageOutlined' },
    { value: 'whatsapp', label: 'WhatsApp', color: 'green', icon: 'WhatsAppOutlined' },
]

export const CHANNEL_TYPE_MAP = Object.fromEntries(CHANNEL_TYPES.map(t => [t.value, t]))

export const REGIONS = [
    { value: 'domestic', label: '国内', color: 'blue' },
    { value: 'overseas', label: '海外', color: 'purple' },
]

export const REGION_MAP = Object.fromEntries(REGIONS.map(r => [r.value, r]))

export const STATUS_MAP = {
    1: { label: '启用', color: 'success' },
    0: { label: '停用', color: 'default' },
}

// 应用级发件人信息字段（独立于通道配置：同一通道可被多个应用选用，各应用对外发件人/签名/号码互不影响）
export const SENDER_FIELDS = {
    senderName: { label: '发件人名称', placeholder: '如：SeeMoCam', maxlength: 50, hint: '显示在收件人邮箱中的发件人名称' },
    senderAddress: { label: '发件人邮箱', placeholder: '如：no-reply@example.com', maxlength: 100, hint: '需为邮件通道允许的发件地址' },
    smsSign: { label: '短信签名', placeholder: '如：SeeMoCam', maxlength: 30, hint: '需与短信通道供应商报备的签名一致' },
    senderNumber: { label: '发送号码', placeholder: '如：+1 555 0100', maxlength: 30, hint: '需与 WhatsApp 通道发送方账号绑定' },
}

export const SENDER_FIELDS_BY_TYPE = {
    email: ['senderName', 'senderAddress'],
    sms: ['smsSign'],
    whatsapp: ['senderNumber'],
}

// 渠道类型 → 供应商列表（含凭证字段与发送方字段定义）
export const PROVIDER_CONFIG = {
    email: [
        {
            value: 'sendgrid',
            label: 'SendGrid',
            credentialFields: [
                { key: 'apiKey', label: 'API Key', secret: true, placeholder: '请输入 SendGrid API Key' },
            ],
            senderFields: ['senderName', 'senderAddress'],
        },
        {
            value: 'aws_ses',
            label: 'AWS SES',
            credentialFields: [
                { key: 'accessKeyId', label: 'AccessKey ID', placeholder: '请输入 AccessKey ID' },
                { key: 'secretAccessKey', label: 'Secret Access Key', secret: true, placeholder: '请输入 Secret Access Key' },
                { key: 'region', label: 'Region', placeholder: '如：us-east-1' },
            ],
            senderFields: ['senderName', 'senderAddress'],
        },
    ],
    sms: [
        {
            value: 'aliyun_sms',
            label: '阿里云短信',
            credentialFields: [
                { key: 'accessKeyId', label: 'AccessKey ID', placeholder: '请输入 AccessKey ID' },
                { key: 'accessKeySecret', label: 'AccessKey Secret', secret: true, placeholder: '请输入 AccessKey Secret' },
            ],
            senderFields: ['smsSign'],
        },
        {
            value: 'tencent_sms',
            label: '腾讯云短信',
            credentialFields: [
                { key: 'secretId', label: 'SecretId', placeholder: '请输入 SecretId' },
                { key: 'secretKey', label: 'SecretKey', secret: true, placeholder: '请输入 SecretKey' },
                { key: 'sdkAppId', label: 'SdkAppId', placeholder: '如：1400000000' },
            ],
            senderFields: ['smsSign'],
        },
    ],
    whatsapp: [
        {
            value: 'meta_whatsapp',
            label: 'Meta WhatsApp Cloud API',
            credentialFields: [
                { key: 'accessToken', label: 'Access Token', secret: true, placeholder: '请输入 Access Token' },
                { key: 'phoneNumberId', label: 'Phone Number ID', placeholder: '请输入 Phone Number ID' },
            ],
            senderFields: ['senderNumber'],
        },
        {
            value: 'twilio_whatsapp',
            label: 'Twilio',
            credentialFields: [
                { key: 'accountSid', label: 'Account SID', placeholder: '请输入 Account SID' },
                { key: 'authToken', label: 'Auth Token', secret: true, placeholder: '请输入 Auth Token' },
            ],
            senderFields: ['senderNumber'],
        },
    ],
}

export function getProviderList(type) {
    return PROVIDER_CONFIG[type] || []
}

export function getProviderConfig(type, provider) {
    return getProviderList(type).find(p => p.value === provider) || null
}

export function getProviderLabel(type, provider) {
    return getProviderConfig(type, provider)?.label || provider || '—'
}

/** 应用级发件人信息字段列表（按通道类型） */
export function getAppSenderFields(type) {
    const keys = SENDER_FIELDS_BY_TYPE[type] || []
    return keys.map(key => ({ key, ...SENDER_FIELDS[key] }))
}

// 业务场景
export const SCENES = [
    { value: 'register', label: '注册' },
    { value: 'forgot_password', label: '忘记密码' },
    { value: 'login', label: '登录', reserved: true },
]

export const SCENE_MAP = Object.fromEntries(SCENES.map(s => [s.value, s]))

// 模板语言：中文、English 必填；其他语言选填；未配置语言统一回退英文（保底英文）
export const LANGUAGES = [
    { value: 'zh', label: '中文', required: true },
    { value: 'en', label: 'English', required: true },
    { value: 'ja', label: '日本語' },
    { value: 'ko', label: '한국어' },
    { value: 'es', label: 'Español' },
    { value: 'fr', label: 'Français' },
    { value: 'de', label: 'Deutsch' },
    { value: 'pt', label: 'Português' },
]

export const LANGUAGE_MAP = Object.fromEntries(LANGUAGES.map(l => [l.value, l]))

export const REQUIRED_LANGUAGES = ['zh', 'en']

export const FALLBACK_LANGUAGE = 'en'

export const TEMPLATE_VARIABLES = ['{code}', '{minutes}', '{appName}']

export const DEFAULT_TEMPLATES = {
    zh: '您的验证码为 {code}，{minutes} 分钟内有效，请勿泄露给他人。',
    en: 'Your verification code is {code}. It expires in {minutes} minutes. Do not share it with anyone.',
}

// 验证码规则范围与默认值
export const RULE_FIELDS = {
    length: { label: '验证码位数', min: 4, max: 8, default: 6, suffix: '位', hint: '4–8 位数字' },
    expireMinutes: { label: '有效期', min: 1, max: 30, default: 5, suffix: '分钟', hint: '1–30 分钟' },
    cooldownSeconds: { label: '发送冷却', min: 30, max: 300, default: 60, suffix: '秒', hint: '30–300 秒' },
    dailyLimit: { label: '单目标每日上限', min: 1, max: 20, default: 10, suffix: '次', hint: '1–20 次' },
    maxVerifyAttempts: { label: '最大校验次数', min: 1, max: 10, default: 5, suffix: '次', hint: '1–10 次' },
}

export const LOG_STATUS_MAP = {
    success: { label: '成功', color: 'success' },
    fail: { label: '失败', color: 'error' },
}

// 区号选项（测试发送 / 发送记录展示用）
export const AREA_CODES = [
    { value: '+86', label: '+86 中国', region: 'domestic' },
    { value: '+1', label: '+1 美国/加拿大', region: 'overseas' },
    { value: '+44', label: '+44 英国', region: 'overseas' },
    { value: '+81', label: '+81 日本', region: 'overseas' },
    { value: '+65', label: '+65 新加坡', region: 'overseas' },
    { value: '+852', label: '+852 中国香港', region: 'overseas' },
]

/** 接收方脱敏（前端二次保底，接口已脱敏） */
export function maskTarget(target = '') {
    if (!target) return '—'
    if (target.includes('@')) {
        const [name, domain] = target.split('@')
        const head = name.slice(0, 1)
        return `${head}${'*'.repeat(Math.max(1, Math.min(3, name.length - 1)))}@${domain}`
    }
    const digits = target.replace(/\D/g, '')
    if (digits.length <= 4) return target
    return `${target.startsWith('+') ? '+' : ''}${digits.slice(0, 2)}****${digits.slice(-4)}`
}

export function formatTime(sec) {
    if (!sec) return '—'
    const d = new Date(sec * 1000)
    const p = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
