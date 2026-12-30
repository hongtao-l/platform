// 重点模块 mock：帮助中心 / FAQ 管理（客服中心）
// 覆盖：通用 FAQ / 指定 APP 专属 FAQ（整体替代，未指定默认通用）/ 分类 / FAQ / 常见问题 / 启用自定义复制通用 / 恢复跟随通用 / APP 配置状态
// 数据为内存数据，增删改在当前会话生效；刷新页面重置
import { ok, fail, nowSec } from '../response.js'
import { getMockIdentity } from './core.js'

let seed = 1000
const nextId = (prefix) => `${prefix}${++seed}`
const clone = (v) => JSON.parse(JSON.stringify(v))

const LANGS = ['zh', 'en', 'zh-Hant', 'ja', 'es']
const LIMITS = { title: 100, body: 5000, keywords: 10, keywordLen: 20, images: 9 }

/* ---------------- 演示图片（内联 SVG，避免外链） ---------------- */
function demoSvg(text) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE6DA"/><stop offset="1" stop-color="#FFD0BC"/></linearGradient></defs><rect width="640" height="300" fill="url(#g)"/><rect x="70" y="70" width="500" height="160" rx="24" fill="#fff" opacity="0.86"/><circle cx="160" cy="150" r="26" fill="#F2612E" opacity="0.75"/><rect x="220" y="118" width="250" height="18" rx="9" fill="#F2612E" opacity="0.65"/><rect x="220" y="152" width="190" height="14" rx="7" fill="#6B4F43" opacity="0.35"/><rect x="220" y="178" width="150" height="14" rx="7" fill="#6B4F43" opacity="0.25"/></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

const langContent = (title, body, keywords = [], images = []) => ({
  zh: { title, body, keywords: keywords.slice(), images: images.slice() },
  en: { title, body, keywords: keywords.slice(), images: images.slice() },
  'zh-Hant': { title: '', body: '', keywords: [], images: [] },
  ja: { title: '', body: '', keywords: [], images: [] },
  es: { title: '', body: '', keywords: [], images: [] },
})

function makeFaq(id, categoryId, order, status, title, body, keywords, images = []) {
  const c = langContent(title, body, keywords, images)
  c.en.title = title
  c.en.body = body
  return {
    id,
    categoryId,
    order,
    status,
    content: c,
    createdAt: nowSec() - 86400 * 10,
    updatedAt: nowSec() - 3600,
  }
}

/* ---------------- 通用 FAQ ---------------- */
const generalCategories = [
  { id: 'gc1', order: 1, status: 1, content: { zh: '设备使用', en: 'Device Usage', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
  { id: 'gc2', order: 2, status: 1, content: { zh: '配网连接', en: 'Wi-Fi & Setup', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
  { id: 'gc3', order: 3, status: 1, content: { zh: '账号与登录', en: 'Account & Login', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
  { id: 'gc4', order: 4, status: 1, content: { zh: '云存储与回放', en: 'Cloud Storage & Playback', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
  { id: 'gc5', order: 5, status: 1, content: { zh: '消息提醒', en: 'Notifications', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
]

const generalFaqs = [
  makeFaq('g1', 'gc1', 1, 1, '设备显示离线怎么办？', '请先检查设备是否通电，指示灯是否正常亮起。\n\n确认设备所在环境的 Wi-Fi 是否正常，尝试重启设备后再观察。\n\n如仍无法恢复，请在设备设置中重新配网，或发送日志联系我们。', ['离线', '掉线', '连接不上'], [demoSvg('device')]),
  makeFaq('g2', 'gc2', 2, 1, '如何重新连接 Wi-Fi？', '进入设备设置，选择「网络设置」。\n\n确认手机连接的是 2.4GHz Wi-Fi，并输入正确的密码。\n\n按页面提示重新配网，等待设备重新上线即可。', ['Wi-Fi', 'wifi', '网络', '配网'], [demoSvg('wifi')]),
  makeFaq('g3', 'gc2', 3, 1, '配网时一直提示连接失败？', '确认设备处于配网待连接状态，指示灯是否闪烁。\n\n检查手机与设备是否在同一网络环境，Wi-Fi 密码是否正确。', ['配网失败', '连接失败', '无法添加'], []),
  makeFaq('g4', 'gc3', 4, 1, '忘记密码怎么办？', '在登录页点击「忘记密码」。\n\n输入注册手机号或邮箱获取验证码。\n\n验证通过后设置新密码并重新登录。', ['密码', '忘记密码', '登录'], []),
  makeFaq('g5', 'gc3', 5, 1, '如何修改绑定的手机号？', '进入「我的 → 账号与安全」。\n\n选择「手机号」，验证原手机号后输入新手机号并完成验证。', ['手机号', '账号', '换绑'], []),
  makeFaq('g6', 'gc4', 6, 1, '云存储如何开通与查看回放？', '在设备卡片上点击「云存储」入口，按提示选择套餐并开通。\n\n开通后可在设备卡片点击「回放」查看云端录像。', ['云存', '回放', '录像'], [demoSvg('cloud')]),
  makeFaq('g7', 'gc4', 7, 1, '回放显示没有录像？', '请确认设备在线且云存储已开通并在有效期内。\n\n确认所选日期与时间范围内有事件或连续录像。', ['回放', '录像', '事件'], []),
  makeFaq('g8', 'gc5', 8, 1, '收不到消息通知？', '请确认手机系统已允许 APP 发送通知权限。\n\n在「我的 → 消息设置」中确认对应事件提醒已开启。', ['通知', '消息', '推送'], []),
  makeFaq('g9', 'gc1', 9, 1, '如何开启隐私模式？', '在首页设备卡片上点击隐私模式开关。\n\n在弹出的确认框中点击「开启」即可。', ['隐私', '关闭镜头'], []),
  makeFaq('g10', 'gc5', 10, 1, '如何关闭设备提示音？', '进入设备设置，选择「声音设置」。\n\n关闭提示音开关即可。', ['提示音', '声音'], []),
  makeFaq('g11', 'gc1', 11, 0, '设备电量显示不准确？', '请确认设备为电池供电且电量信息已同步。\n\n尝试将设备充电至满电后重新查看。', ['电量', '充电'], []),
  makeFaq('g12', 'gc2', 12, 1, '设备支持 4G 流量卡吗？', '部分机型支持 4G 流量卡，具体请查看设备型号说明。\n\n插入流量卡后可在设备设置中查看 SIM 卡状态。', ['4G', '流量卡', 'SIM'], []),
]

/* 英文内容补充（示例数据，保持多语言可演示） */
function fillEn(faq, enTitle, enBody) {
  faq.content.en = { title: enTitle, body: enBody, keywords: faq.content.en.keywords, images: faq.content.en.images }
  return faq
}
fillEn(generalFaqs[0], 'What should I do if the device shows offline?', 'Check whether the device is powered on and the indicator light is working.\n\nMake sure the Wi-Fi in the device environment works properly, then restart the device.\n\nIf it still does not recover, re-connect the device or send logs to us.')
fillEn(generalFaqs[1], 'How do I reconnect to Wi-Fi?', 'Go to Device Settings and choose Network Settings.\n\nMake sure your phone is connected to a 2.4GHz Wi-Fi network and enter the correct password.\n\nFollow the on-screen steps to complete setup.')
fillEn(generalFaqs[2], 'Why does setup keep failing to connect?', 'Make sure the device is in pairing mode and the indicator is blinking.\n\nCheck that the phone and device are in the same network environment and the Wi-Fi password is correct.')
fillEn(generalFaqs[3], 'What if I forget my password?', 'Tap Forgot Password on the login page.\n\nEnter your registered phone number or email to get a verification code.\n\nSet a new password after verification and log in again.')
fillEn(generalFaqs[4], 'How do I change my bound phone number?', 'Go to Me → Account & Security.\n\nChoose Phone Number, verify the old number, then enter and verify the new number.')
fillEn(generalFaqs[5], 'How do I subscribe to cloud storage and view playback?', 'Tap Cloud Storage on the device card and follow the steps to subscribe.\n\nAfter subscribing, tap Playback on the device card to view cloud recordings.')
fillEn(generalFaqs[6], 'Why is there no recording in playback?', 'Make sure the device is online and cloud storage is active.\n\nCheck that there are events or continuous recordings within the selected time range.')
fillEn(generalFaqs[7], 'Why am I not receiving notifications?', 'Make sure notifications are allowed for the app in system settings.\n\nGo to Me → Notification Settings and enable the relevant event alerts.')
fillEn(generalFaqs[8], 'How do I enable privacy mode?', 'Tap the privacy mode switch on the device card on the home page.\n\nTap Enable in the confirmation dialog.')
fillEn(generalFaqs[9], 'How do I turn off device sounds?', 'Go to Device Settings and choose Sound Settings.\n\nTurn off the prompt sound switch.')
fillEn(generalFaqs[10], 'Why is the battery level inaccurate?', 'Make sure the device is battery powered and battery info is synced.\n\nCharge the device fully and check again.')
fillEn(generalFaqs[11], 'Does the device support a 4G SIM card?', 'Some models support 4G SIM cards. Check the device model guide.\n\nInsert the SIM card and check its status in Device Settings.')

/* ---------------- APP 列表 ---------------- */
const apps = [
  { appCode: 'APP20260001', appName: 'Fanco', companyId: '1001', companyName: '示例智能科技有限公司' },
  { appCode: 'APP20260002', appName: 'OKSee', companyId: '1001', companyName: '示例智能科技有限公司' },
  { appCode: 'APP20260003', appName: 'SeemoCam', companyId: '2002', companyName: '另一家企业有限公司' },
  { appCode: 'APP20260004', appName: 'CareCam', companyId: '1001', companyName: '示例智能科技有限公司' },
]

/* ---------------- 数据存储 ---------------- */
const store = {
  general: {
    categories: clone(generalCategories),
    faqs: clone(generalFaqs),
    commonIds: ['g1', 'g2', 'g4', 'g6', 'g8'],
    version: 1,
    updatedAt: nowSec() - 3600,
  },
  apps: {
    APP20260001: { mode: 'follow', content: null, preserved: null, updatedAt: nowSec() - 7200 },
    APP20260002: {
      mode: 'custom',
      content: {
        categories: [
          { id: 'ac1', order: 1, status: 1, content: { zh: 'Fanco 专属功能', en: 'Fanco Features', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
          { id: 'ac2', order: 2, status: 1, content: { zh: '账号与安全', en: 'Account & Security', 'zh-Hant': '', ja: '', es: '' }, updatedAt: nowSec() - 86400 },
        ],
        faqs: [
          makeFaq('af1', 'ac1', 1, 1, '如何开启 OKSee 消息免打扰？', '进入「我的 → 消息设置」。\n\n开启「免打扰」并选择免打扰时段。', ['免打扰', 'OKSee', '通知'], []),
          makeFaq('af2', 'ac1', 2, 1, 'OKSee 会员权益有哪些？', 'OKSee 会员可享受云存储扩容、AI 事件提醒等权益。\n\n可在「我的 → 会员中心」查看详情。', ['会员', '权益', 'OKSee'], [demoSvg('member')]),
          makeFaq('af3', 'ac2', 3, 1, '如何开启二次验证？', '进入「我的 → 安全与隐私」。\n\n打开「登录二次验证」并完成绑定。', ['二次验证', '安全', '验证'], []),
        ],
        commonIds: ['af1', 'af2'],
        version: 1,
        updatedAt: nowSec() - 7200,
      },
      preserved: null,
      updatedAt: nowSec() - 7200,
    },
    APP20260003: {
      mode: 'custom',
      content: { categories: [], faqs: [], commonIds: [], version: 1, updatedAt: nowSec() - 10800 },
      preserved: null,
      updatedAt: nowSec() - 10800,
    },
    APP20260004: { mode: 'follow', content: null, preserved: null, updatedAt: nowSec() - 9000 },
  },
}
const identity = () => getMockIdentity()
const isPlatform = () => identity() !== 'enterprise'
const enterpriseCompanyId = () => '1001'

function visibleApps() {
  if (isPlatform()) return apps
  return apps.filter(a => a.companyId === enterpriseCompanyId())
}
function appMeta(appCode) {
  return apps.find(a => a.appCode === appCode)
}
function scopeContent(scopeType, appCode) {
  if (scopeType === 'general') return store.general
  const slot = store.apps[appCode]
  if (!slot) return null
  return slot.mode === 'custom' ? slot.content : null
}
function bump(content) {
  if (!content) return
  content.version = (content.version || 0) + 1
  content.updatedAt = nowSec()
}
function validateFaqPayload(faq) {
  if (!faq || !faq.categoryId) return '请选择所属分类'
  if (!LANGS.includes('zh')) return '语言配置异常'
  for (const lang of ['zh', 'en']) {
    const c = faq.content?.[lang]
    if (!c || !String(c.title || '').trim()) return lang === 'zh' ? '请输入中文标题' : '请输入英文标题（English title is required）'
    if (String(c.title).length > LIMITS.title) return '标题不能超过 100 字'
    if (!String(c.body || '').trim()) return lang === 'zh' ? '请输入中文解答内容' : '请输入英文解答内容（English answer is required）'
    if (String(c.body).length > LIMITS.body) return '解答内容不能超过 5000 字'
    const kws = (c.keywords || []).filter(k => String(k || '').trim())
    if (kws.length > LIMITS.keywords) return '每条 FAQ 最多添加 10 个关键词'
    if (kws.some(k => String(k).length > LIMITS.keywordLen)) return '单个关键词不超过 20 字'
    if ((c.images || []).length > LIMITS.images) return '每个语言最多上传 9 张图片'
  }
  for (const lang of LANGS.filter(l => l !== 'zh' && l !== 'en')) {
    const c = faq.content?.[lang]
    if (!c) continue
    const t = String(c.title || '').trim()
    const b = String(c.body || '').trim()
    if ((t && !b) || (!t && b)) return '其他语言的标题与解答内容需同时填写'
    if (String(c.title || '').length > LIMITS.title) return '标题不能超过 100 字'
    if (String(c.body || '').length > LIMITS.body) return '解答内容不能超过 5000 字'
    if ((c.keywords || []).filter(k => String(k || '').trim()).length > LIMITS.keywords) return '每条 FAQ 最多添加 10 个关键词'
  }
  const order = Number(faq.order)
  if (!Number.isInteger(order) || order < 0 || order > 9999) return '排序值需为 0–9999 的整数'
  return ''
}
function normalizeFaqPayload(faq) {
  const out = clone(faq)
  out.order = Number(out.order) || 0
  out.status = Number(out.status) ? 1 : 0
  out.content = out.content || {}
  for (const lang of LANGS) {
    const c = out.content[lang] || {}
    out.content[lang] = {
      title: String(c.title || '').trim(),
      body: String(c.body || '').trim(),
      keywords: [...new Set((c.keywords || []).map(k => String(k || '').trim()).filter(Boolean))],
      images: (c.images || []).filter(Boolean),
    }
  }
  return out
}
function cleanCommon(content) {
  if (!content) return
  const valid = new Set(
    content.faqs
      .filter(f => f.status === 1 && (content.categories.find(c => c.id === f.categoryId)?.status === 1))
      .map(f => f.id),
  )
  content.commonIds = (content.commonIds || []).filter(id => valid.has(id))
}
function appStats(appMetaObj) {
  const slot = store.apps[appMetaObj.appCode]
  if (!slot) return { mode: 'follow', hasPreserved: false, faqTotal: 0, faqOnline: 0, updatedAt: store.general.updatedAt }
  if (slot.mode !== 'custom') {
    return { mode: 'follow', hasPreserved: !!slot.preserved || !!(slot.content && slot.content.faqs?.length), faqTotal: 0, faqOnline: 0, updatedAt: store.general.updatedAt }
  }
  const c = slot.content || { faqs: [] }
  cleanCommon(c)
  const faqTotal = c.faqs.length
  const faqOnline = c.faqs.filter(f => f.status === 1 && c.categories.find(x => x.id === f.categoryId)?.status === 1).length
  return { mode: 'custom', hasPreserved: false, faqTotal, faqOnline, updatedAt: slot.updatedAt || c.updatedAt || 0 }
}
function findFaq(content, id) {
  return content?.faqs.find(f => f.id === id)
}
function ensureEditable(scopeType, appCode) {
  if (scopeType === 'general') {
    if (!isPlatform()) return '企业管理员无权修改通用 FAQ'
    return ''
  }
  const meta = appMeta(appCode)
  if (!meta) return '应用不存在或已停用'
  if (!isPlatform() && meta.companyId !== enterpriseCompanyId()) return '无权限操作该应用'
  return ''
}
function cloneContentWithNewIds(src) {
  const catMap = {}
  const categories = (src.categories || []).map(c => {
    const id = nextId('c')
    catMap[c.id] = id
    return { ...clone(c), id, updatedAt: nowSec() }
  })
  const faqMap = {}
  const faqs = (src.faqs || []).map(f => {
    const id = nextId('f')
    faqMap[f.id] = id
    return { ...clone(f), id, categoryId: catMap[f.categoryId] || '', createdAt: nowSec(), updatedAt: nowSec() }
  })
  const commonIds = (src.commonIds || []).map(id => faqMap[id]).filter(Boolean)
  return { categories, faqs, commonIds, version: 1, updatedAt: nowSec() }
}

/* ---------------- 接口处理 ---------------- */
function handleAppsList() {
  const list = visibleApps().map(a => ({
    ...a,
    ...appStats(a),
  }))
  return ok({ list, total: list.length })
}

function handleContent({ body }) {
  const { scopeType = 'general', appCode } = body || {}
  if (scopeType === 'general') {
    cleanCommon(store.general)
    return ok({
      scopeType: 'general',
      mode: 'general',
      editable: isPlatform(),
      categories: clone(store.general.categories),
      faqs: clone(store.general.faqs),
      commonIds: clone(store.general.commonIds),
      version: store.general.version,
      updatedAt: store.general.updatedAt,
    })
  }
  const meta = appMeta(appCode)
  if (!meta) return fail('应用不存在或已停用')
  if (!isPlatform() && meta.companyId !== enterpriseCompanyId()) return fail('无权限访问该应用')
  const slot = store.apps[appCode]
  if (slot.mode !== 'custom') {
    return ok({
      scopeType: 'app',
      appCode,
      mode: 'follow',
      hasPreserved: !!(slot.preserved && slot.preserved.faqs && slot.preserved.faqs.length) || !!(slot.content && slot.content.faqs && slot.content.faqs.length),
      editable: true,
      categories: [],
      faqs: [],
      commonIds: [],
      version: 0,
      updatedAt: store.general.updatedAt,
    })
  }
  cleanCommon(slot.content)
  return ok({
    scopeType: 'app',
    appCode,
    mode: 'custom',
    hasPreserved: false,
    editable: true,
    categories: clone(slot.content.categories),
    faqs: clone(slot.content.faqs),
    commonIds: clone(slot.content.commonIds),
    version: slot.content.version,
    updatedAt: slot.content.updatedAt,
  })
}

function handleFaqSave({ body, isCreate }) {
  const { scopeType = 'general', appCode, faq } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围未开启自定义或不存在')
  if (isCreate) {
    const v = validateFaqPayload(faq)
    if (v) return fail(v)
    const normalized = normalizeFaqPayload(faq)
    const item = {
      ...normalized,
      id: nextId('f'),
      createdAt: nowSec(),
      updatedAt: nowSec(),
    }
    content.faqs.push(item)
    if (item.status !== 1) cleanCommon(content)
    bump(content)
    return ok(clone(item))
  }
  const existing = findFaq(content, faq?.id)
  if (!existing) return fail('条目不存在或已删除')
  const v = validateFaqPayload(faq)
  if (v) return fail(v)
  const normalized = normalizeFaqPayload(faq)
  Object.assign(existing, normalized, { updatedAt: nowSec() })
  cleanCommon(content)
  bump(content)
  return ok(clone(existing))
}

function handleFaqDelete({ body }) {
  const { scopeType = 'general', appCode, id } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围不存在')
  const idx = content.faqs.findIndex(f => f.id === id)
  if (idx < 0) return fail('条目不存在或已删除')
  content.faqs.splice(idx, 1)
  content.commonIds = content.commonIds.filter(x => x !== id)
  cleanCommon(content)
  bump(content)
  return ok(true)
}

function handleFaqStatus({ body }) {
  const { scopeType = 'general', appCode, id, status, ids, batch } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围不存在')
  const targetStatus = Number(status) ? 1 : 0
  const targetIds = batch ? (ids || []) : [id]
  if (!targetIds.length) return fail('请选择要操作的 FAQ')
  let count = 0
  for (const fid of targetIds) {
    const f = findFaq(content, fid)
    if (!f) continue
    if (targetStatus === 1) {
      const cat = content.categories.find(c => c.id === f.categoryId)
      if (!cat) return fail('所属分类不存在，请先编辑选择分类')
      if (cat.status !== 1) return fail('所属分类已停用，请先启用分类')
    }
    f.status = targetStatus
    f.updatedAt = nowSec()
    count++
  }
  cleanCommon(content)
  bump(content)
  return ok({ count })
}

function handleCategorySave({ body, isCreate }) {
  const { scopeType = 'general', appCode, category } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围不存在')
  const c = category || {}
  for (const lang of ['zh', 'en']) {
    const name = String(c.content?.[lang] || '').trim()
    if (!name) return fail(lang === 'zh' ? '请输入中文分类名称' : '请输入英文分类名称')
    if (name.length > 50) return fail('分类名称不能超过 50 字')
  }
  for (const lang of LANGS) {
    if (String(c.content?.[lang] || '').trim().length > 50) return fail('分类名称不能超过 50 字')
  }
  const order = Number(c.order)
  if (!Number.isInteger(order) || order < 0 || order > 9999) return fail('排序值需为 0–9999 的整数')
  // 同语言重名校验
  for (const other of content.categories) {
    if (!isCreate && other.id === c.id) continue
    for (const lang of LANGS) {
      const a = String(c.content?.[lang] || '').trim().toLowerCase()
      const b = String(other.content?.[lang] || '').trim().toLowerCase()
      if (a && b && a === b) return fail('分类名称已存在')
    }
  }
  const payload = {
    order,
    status: Number(c.status) ? 1 : 0,
    content: Object.fromEntries(LANGS.map(l => [l, String(c.content?.[l] || '').trim()])),
    updatedAt: nowSec(),
  }
  if (isCreate) {
    if (content.categories.length >= 20) return fail('分类数量已达上限（20 个）')
    const item = { ...payload, id: nextId('c') }
    content.categories.push(item)
    bump(content)
    return ok(clone(item))
  }
  const existing = content.categories.find(x => x.id === c.id)
  if (!existing) return fail('分类不存在或已删除')
  Object.assign(existing, payload)
  cleanCommon(content)
  bump(content)
  return ok(clone(existing))
}

function handleCategoryDelete({ body }) {
  const { scopeType = 'general', appCode, id } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围不存在')
  const count = content.faqs.filter(f => f.categoryId === id).length
  if (count > 0) return fail(`该分类下存在 ${count} 条 FAQ，请先迁移或删除后再删除分类`)
  const idx = content.categories.findIndex(c => c.id === id)
  if (idx < 0) return fail('分类不存在或已删除')
  content.categories.splice(idx, 1)
  bump(content)
  return ok(true)
}

function handleCategoryStatus({ body }) {
  const { scopeType = 'general', appCode, id, status } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围不存在')
  const cat = content.categories.find(c => c.id === id)
  if (!cat) return fail('分类不存在或已删除')
  cat.status = Number(status) ? 1 : 0
  cat.updatedAt = nowSec()
  cleanCommon(content)
  bump(content)
  return ok(clone(cat))
}

function handleCommonSave({ body }) {
  const { scopeType = 'general', appCode, commonIds } = body || {}
  const err = ensureEditable(scopeType, appCode)
  if (err) return fail(err)
  const content = scopeContent(scopeType, appCode)
  if (!content) return fail('当前范围不存在')
  const ids = Array.isArray(commonIds) ? commonIds : []
  if (ids.length > 10) return fail('常见问题最多设置 10 条，请先移除一条')
  const seen = new Set()
  const out = []
  for (const id of ids) {
    if (seen.has(id)) continue
    const f = findFaq(content, id)
    if (!f) continue
    if (f.status !== 1) return fail('只能将已上架的 FAQ 设为常见问题')
    const cat = content.categories.find(c => c.id === f.categoryId)
    if (!cat || cat.status !== 1) return fail('该 FAQ 所属分类已停用，无法设为常见问题')
    seen.add(id)
    out.push(id)
  }
  content.commonIds = out
  bump(content)
  return ok({ commonIds: clone(out) })
}

function handleEnableCustom({ body }) {
  const { appCode, option = 'copy' } = body || {}
  const meta = appMeta(appCode)
  if (!meta) return fail('应用不存在或已停用')
  if (!isPlatform() && meta.companyId !== enterpriseCompanyId()) return fail('无权限操作该应用')
  const slot = store.apps[appCode]
  if (!slot) return fail('应用不存在或已停用')
  if (slot.mode === 'custom') return ok({ mode: 'custom', changed: false })
  const hasPreserved = !!(slot.preserved || slot.content)
  let nextContent = null
  if (option === 'preserve' && hasPreserved) {
    nextContent = clone(slot.preserved || slot.content)
  } else if (option === 'overwrite' || option === 'copy') {
    if (option === 'overwrite' && !hasPreserved) {
      nextContent = cloneContentWithNewIds(store.general)
    } else if (option === 'copy') {
      nextContent = cloneContentWithNewIds(store.general)
    } else {
      // overwrite 但无保留内容时按复制通用处理
      nextContent = cloneContentWithNewIds(store.general)
    }
  } else {
    // blank
    nextContent = { categories: [], faqs: [], commonIds: [], version: 1, updatedAt: nowSec() }
  }
  slot.mode = 'custom'
  slot.content = nextContent
  slot.preserved = null
  slot.updatedAt = nowSec()
  return ok({ mode: 'custom', changed: true })
}

function handleRestoreFollow({ body }) {
  const { appCode } = body || {}
  const meta = appMeta(appCode)
  if (!meta) return fail('应用不存在或已停用')
  if (!isPlatform() && meta.companyId !== enterpriseCompanyId()) return fail('无权限操作该应用')
  const slot = store.apps[appCode]
  if (!slot) return fail('应用不存在或已停用')
  if (slot.mode !== 'custom') return ok({ mode: 'follow', changed: false })
  slot.preserved = slot.content ? clone(slot.content) : null
  slot.mode = 'follow'
  slot.updatedAt = nowSec()
  return ok({ mode: 'follow', changed: true })
}

export const csHelpCenterHandlers = [
  { path: '/cs/helpCenter/apps/list', method: 'POST', handler: handleAppsList },
  { path: '/cs/helpCenter/content', method: 'POST', handler: handleContent },
  { path: '/cs/helpCenter/faq/create', method: 'POST', handler: (ctx) => handleFaqSave({ ...ctx, isCreate: true }) },
  { path: '/cs/helpCenter/faq/update', method: 'POST', handler: (ctx) => handleFaqSave({ ...ctx, isCreate: false }) },
  { path: '/cs/helpCenter/faq/delete', method: 'POST', handler: handleFaqDelete },
  { path: '/cs/helpCenter/faq/status', method: 'POST', handler: handleFaqStatus },
  { path: '/cs/helpCenter/faq/batch-status', method: 'POST', handler: (ctx) => handleFaqStatus({ ...ctx, body: { ...(ctx.body || {}), batch: true } }) },
  { path: '/cs/helpCenter/category/create', method: 'POST', handler: (ctx) => handleCategorySave({ ...ctx, isCreate: true }) },
  { path: '/cs/helpCenter/category/update', method: 'POST', handler: (ctx) => handleCategorySave({ ...ctx, isCreate: false }) },
  { path: '/cs/helpCenter/category/delete', method: 'POST', handler: handleCategoryDelete },
  { path: '/cs/helpCenter/category/status', method: 'POST', handler: handleCategoryStatus },
  { path: '/cs/helpCenter/common/save', method: 'POST', handler: handleCommonSave },
  { path: '/cs/helpCenter/app/enable-custom', method: 'POST', handler: handleEnableCustom },
  { path: '/cs/helpCenter/app/restore-follow', method: 'POST', handler: handleRestoreFollow },
]
