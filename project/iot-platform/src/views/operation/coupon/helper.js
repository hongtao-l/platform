import dayjs from 'dayjs'
// 时间口径统一为 UTC（技术方案 §6.10）→ 本模块自己 extend，不依赖 main.js 的全局注册
// （单测直接 import 本文件，不加载 main.js；dayjs 重复 extend 是幂等的）
import utc from 'dayjs/plugin/utc'
// 语言清单与多语言组件共用（名称多语言按钮的「总数」口径）
import languageList from '../../../components/multilingual/language.json'

dayjs.extend(utc)

/**
 * 卡券模块枚举与格式化工具（三个页面 + 三个弹层共用）
 *
 * 页面设计：herness/02-技术设计/web端/页面设计/卡券-页面设计.md §4.2
 * 技术方案：herness/02-技术设计/golang端/技术方案/卡券-技术方案.md §4.4 / §6.10
 *
 * 本文件是纯 ES 模块（不引 Vue / antdv），便于 vitest 直接断言。
 */

// ==================== 券类型 ====================

export const COUPON_TYPE_OPTIONS = [
    { value: 1, label: '兑换券' },
    { value: 2, label: '折扣券' },
    { value: 3, label: '满减券' },
]

export const COUPON_TYPE_COLOR = { 1: 'gold', 2: 'blue', 3: 'purple' }

export const COUPON_TYPE_MAP = { 1: '兑换券', 2: '折扣券', 3: '满减券' }

// ==================== 卡券状态（展示口径 1可用 2已过期 3已作废）====================
// 库内 coupon.status 只有「1 可用 / 2 已作废」，「已过期」由后端读时派生。
// ⚠️ 前端一律用后端回传的展示值建表，禁止把展示值写回接口。

export const COUPON_STATUS_OPTIONS = [
    { value: 1, label: '可用' },
    { value: 2, label: '已过期' },
    { value: 3, label: '已作废' },
]

export const COUPON_STATUS_COLOR = { 1: 'success', 2: 'warning', 3: 'default' }

export const COUPON_STATUS_MAP = { 1: '可用', 2: '已过期', 3: '已作废' }

// ==================== 券码状态（展示口径 1未发放 2未使用 3已核销 4已作废 5已过期）====================
// ⚠️ 「已过期」是 **5**，不是 3——v2 新增了「未发放 = 1」，整个序号后移一位。
// 1~4 与库内 coupon_code.status 同值；5 为后端读时派生，**没有对应的存储值**。

export const COUPON_CODE_STATUS_OPTIONS = [
    { value: 1, label: '未发放' },
    { value: 2, label: '未使用' },
    { value: 3, label: '已核销' },
    { value: 4, label: '已作废' },
    { value: 5, label: '已过期' },
]

export const COUPON_CODE_STATUS_COLOR = { 1: 'cyan', 2: 'blue', 3: 'success', 4: 'default', 5: 'warning' }

export const COUPON_CODE_STATUS_MAP = {
    1: '未发放', 2: '未使用', 3: '已核销', 4: '已作废', 5: '已过期',
}

/**
 * 券码展示状态 → 库内存储状态。
 * 1~4 与库内同值；5「已过期」为读时派生，**无存储值** → 返回 null。
 *
 * 用途：防止实现者把派生值当存储值用（例如用它拼「可作废」判定或回写接口）。
 */
export const COUPON_CODE_STORAGE_STATUS = { 1: 1, 2: 2, 3: 3, 4: 4 }

export function couponCodeStorageStatus(displayStatus) {
    const key = Number(displayStatus)
    return Object.prototype.hasOwnProperty.call(COUPON_CODE_STORAGE_STATUS, key)
        ? COUPON_CODE_STORAGE_STATUS[key]
        : null
}

// 发放记录页只展示已发放券码 → 复用同一份状态表，去掉「未发放」
export const COUPON_ISSUE_RECORD_STATUS_OPTIONS = COUPON_CODE_STATUS_OPTIONS.filter((o) => o.value !== 1)

// ==================== 发放目标类型 ====================

export const COUPON_TARGET_TYPE_OPTIONS = [
    { value: 1, label: '设备 License' },
    { value: 2, label: '用户 UID' },
    { value: 3, label: '用户手机号' },
    { value: 4, label: '用户邮箱' },
]

export const COUPON_TARGET_TYPE_COLOR = { 1: 'cyan', 2: 'geekblue', 3: 'green', 4: 'orange' }

// 需要额外选定「企业」的目标类型（用户 2026-10-13）：手机号 / 邮箱是**跨企业**标识，
// 同一手机号可能属于任意企业，故发放时必须显式指定企业；License / UID 天然属于本企业。
export const COUPON_TARGET_TYPE_NEED_COMPANY = [3, 4]

export const COUPON_TARGET_TYPE_MAP = {
    1: '设备 License', 2: '用户 UID', 3: '用户手机号', 4: '用户邮箱',
}

// ==================== 发放源 / 发放状态（2026-10-12 新增）====================

// 发放源：谁发的券。生态平台=运营在平台上提交的发放；其他方式=SaaS 自主发放后同步过来（含 C 端路径）
export const COUPON_ISSUE_SOURCE_OPTIONS = [
    { value: 1, label: '生态平台' },
    { value: 2, label: '其他方式' },
]

export const COUPON_ISSUE_SOURCE_MAP = { 1: '生态平台', 2: '其他方式' }

// 发放状态：这次发放到底成没成（**与券码状态是两个独立维度**）
// 发放中的行还没有券码（后端 code 为 NULL），券码列应展示 `-`
export const COUPON_ISSUE_STATUS_OPTIONS = [
    { value: 1, label: '发放中' },
    { value: 2, label: '发放成功' },
    { value: 3, label: '发放失败' },
]

export const COUPON_ISSUE_STATUS_MAP = { 1: '发放中', 2: '发放成功', 3: '发放失败' }

// a-tag 配色：发放中=处理中、成功=成功、失败=错误
// ⚠️ 与券码状态配色（COUPON_CODE_STATUS_COLOR）是**两张独立的表**，不要合并
export const COUPON_ISSUE_STATUS_COLOR = { 1: 'processing', 2: 'success', 3: 'error' }

// ==================== 上限常量（与后端 global 常量一致）====================

export const COUPON_MINT_MAX = 10000 // CouponMintMaxCount
export const COUPON_ISSUE_MAX_TARGETS = 10000 // CouponIssueMaxTargets
export const COUPON_PER_USER_LIMIT_MAX = 10000 // CouponPerUserLimitMax（v2.32 每人最多可领取张数）

// ==================== 导出耗时估算（沿用 /order/services 既有口径）====================

export const EXPORT_ROWS_PER_SEC = 2300

/**
 * 预估导出耗时（秒），用于「数据量较大」的二次确认文案
 */
export function estimateExportSeconds(total) {
    return Math.ceil((Number(total) || 0) / EXPORT_ROWS_PER_SEC)
}

/**
 * 导出请求超时（毫秒）：按预估耗时留 50% 余量，下限 30 秒
 */
export function estimateExportTimeout(total) {
    return Math.max(30000, Math.ceil(((Number(total) || 0) / EXPORT_ROWS_PER_SEC) * 1.5 * 1000))
}

// ==================== 格式化 ====================

/**
 * 金额（分）→ 带币种符号的字符串
 * 与后端 exportCouponRecordLogic.go 的 formatCouponAmount 保持同口径，
 * 否则页面展示与导出 CSV 会对不上：
 * - 空值（null / undefined / '' / 非数字）→ '-'
 * - 金额 0 且无币种 → '-'（后端同款特判）
 * - 其余 → 符号 + 两位小数（未知币种只有数字，不加符号）
 */
export function formatCouponAmount(amount, currency) {
    if (amount === null || amount === undefined || amount === '') return '-'
    const n = Number(amount)
    if (!Number.isFinite(n)) return '-'
    const symbol = currency === 'USD' ? '$' : currency === 'CNY' ? '¥' : ''
    if (n === 0 && !symbol) return '-'
    return `${symbol}${(n / 100).toFixed(2)}`
}

/**
 * 秒级时间戳 → 'YYYY-MM-DD HH:mm'（**UTC 墙钟**）；空值 / 0 / 非法值 → '-'
 * 后端不返回格式化后的时间字段，一律前端格式化。
 *
 * ⚠️ 必须 `.utc()`：默认的 `dayjs.unix(n).format()` 走**浏览器本地时区**，
 * 非 UTC 浏览器看到的时刻会和导出 CSV / 库内值差一个时区（技术方案 §6.10）。
 */
export function formatTime(sec) {
    const n = Number(sec)
    if (!sec || !Number.isFinite(n) || n <= 0) return '-'
    const d = dayjs.unix(n).utc()
    return d.isValid() ? d.format('YYYY-MM-DD HH:mm') : '-'
}

/**
 * 秒级时间戳 → 'YYYY-MM-DD HH:mm'（**浏览器当前时区墙钟**）；空值 / 0 / 非法值 → '-'
 * 仅用于在 UTC 时间下方补充展示本地时刻，主口径仍以 formatTime（UTC）为准。
 */
export function formatLocalTime(sec) {
    const n = Number(sec)
    if (!sec || !Number.isFinite(n) || n <= 0) return '-'
    const d = dayjs.unix(n)
    return d.isValid() ? d.format('YYYY-MM-DD HH:mm') : '-'
}

// 时间选择器与秒级时间戳互转时用的墙钟格式（含秒，避免丢弃选择器里的秒精度）
const WALL_CLOCK_FORMAT = 'YYYY-MM-DD HH:mm:ss'

/**
 * 时间选择器的值 → 「墙钟按 UTC 解释」的秒级时间戳
 *
 * 卡券的时间口径统一为 **UTC**（技术方案 §6.10）：运营在时间选择器里看到什么墙钟、
 * 输入什么墙钟，它就是 UTC 墙钟本身，与库内 `datetime`（UTC 墙钟）、页面展示、
 * CSV 导出四者逐字一致。
 *
 * 选择器给回来的值有两种形态，都按「先取墙钟、再当 UTC」处理：
 * - 查询表单里 `value-format="X"` 的（index.vue）→ 字符串秒数
 * - 直接绑 dayjs 的（发放/核销筛选、卡券表单）→ 提交前调本函数
 * ⚠️ 因此不能直接用 `.unix()` / `Number(v)` —— 那是「按浏览器本地时区解释」，
 * UTC+8 浏览器上会整体偏 8 小时（且偏差随浏览器时区变化，落库值不可复现）。
 */
export function pickerToUtcUnix(value) {
    if (value === null || value === undefined || value === '') return undefined
    const isSeconds = typeof value === 'string' || typeof value === 'number'
    if (isSeconds) {
        // 秒数形态（'X' 秒串 / 数字）额外判 0 与非法值：0 是「空」的另一种写法，
        // 放过去会落成 1970-01-01（与 formatTime / utcUnixToPicker 的 0 语义保持一致）
        const n = Number(value)
        if (!Number.isFinite(n) || n <= 0) return undefined
    }
    const wall = isSeconds ? dayjs.unix(Number(value)) : dayjs(value)
    if (!wall.isValid()) return undefined
    return dayjs.utc(wall.format(WALL_CLOCK_FORMAT)).unix()
}

/**
 * 「墙钟按 UTC 解释」的秒级时间戳 → 时间选择器的回显值
 *
 * ⚠️ 回显不能写 `dayjs.unix(n)`：那会在选择器里显示**浏览器本地**墙钟，与列表 /
 * CSV 的 UTC 展示差一个时区；而本函数刻意返回**本地模式**的 dayjs，只是墙钟取 UTC 那串，
 * 于是「选择器显示什么 = 列表显示什么」，且提交时能被 `pickerToUtcUnix` 原样还原
 * （不依赖 antdv 内部如何处理 utc 模式的 dayjs）。
 */
export function utcUnixToPicker(unix) {
    const n = Number(unix)
    if (!unix || !Number.isFinite(n) || n <= 0) return undefined
    return dayjs(dayjs.unix(n).utc().format(WALL_CLOCK_FORMAT))
}

/**
 * 每人最多可领取张数 → 展示文案（v2.32）
 *
 * 后端为 `*uint32`：`null` = 不限（不是 0、也不是空串）。
 * 列表列与券码明细基础信息共用，避免两处文案漂移。
 */
export function perUserLimitText(value) {
    if (value === null || value === undefined || value === '') return '不限'
    const n = Number(value)
    if (!Number.isFinite(n) || n <= 0) return '不限'
    return `${n} 张`
}

/**
 * 每人最多可领取张数校验：留空合法（= 不限），有值必须是 1~10000 的整数。
 *
 * ⚠️ 与「最高抵扣」同款：`a-input-number` 的 `:min` 只防步进，手输 0 / 负数仍能进来。
 * 「留空」与「填 0」语义不同——留空不带该键（后端落 NULL = 不限），填 0 会被后端拒。
 */
export function isBlankOrValidPerUserLimit(v) {
    if (isBlank(v)) return true
    const n = Number(v)
    if (!Number.isFinite(n) || !Number.isInteger(n)) return false
    return n >= 1 && n <= COUPON_PER_USER_LIMIT_MAX
}

/**
 * 折扣率 → 「X 折」（0.8 → 「8 折」，0.85 → 「8.5 折」）
 * 非法/空值 → '-'
 */
export function discountRateText(discountRate) {
    if (discountRate === null || discountRate === undefined || discountRate === '') return '-'
    const rate = Number(discountRate)
    if (!Number.isFinite(rate) || rate <= 0) return '-'
    return `${Number((rate * 10).toFixed(2))} 折`
}

/**
 * 券规格文案（列表 / 券码明细基础信息共用）
 *
 * - 折扣券：折扣率 [+ 最高抵扣（只展示已填币种，不出现另一币种的 0/'-' 占位）]
 * - 满减券：国内满减 [；海外满减]
 * - 兑换券：兑换 + 套餐名/ID
 */
export function formatCouponSpec(record) {
    const r = record || {}
    const type = Number(r.couponType)

    if (type === 2) {
        const text = discountRateText(r.discountRate)
        if (text === '-') return '-'
        const limits = []
        // 两个上限是各自独立选填，只展示「有值」的那个（留空 / 0 都不出现占位）
        if (hasAmount(r.maxDiscountCny)) limits.push(formatCouponAmount(r.maxDiscountCny, 'CNY'))
        if (hasAmount(r.maxDiscountUsd)) limits.push(formatCouponAmount(r.maxDiscountUsd, 'USD'))
        return limits.length ? `${text}（最高抵扣 ${limits.join(' / ')}）` : text
    }

    if (type === 3) {
        if (!hasAmount(r.fullAmountCny) && !hasAmount(r.reduceAmountCny)) return '-'
        let text = `满 ${formatCouponAmount(r.fullAmountCny, 'CNY')} 减 ${formatCouponAmount(r.reduceAmountCny, 'CNY')}`
        // 海外档为「同填同空」，只在一对都有值（> 0）时展示；0 表示未配置
        if (hasAmount(r.fullAmountUsd) && hasAmount(r.reduceAmountUsd)) {
            text += `；满 ${formatCouponAmount(r.fullAmountUsd, 'USD')} 减 ${formatCouponAmount(r.reduceAmountUsd, 'USD')}`
        }
        return text
    }

    if (type === 1) {
        return `兑换「${r.packageName || r.packageId || '指定套餐'}」`
    }

    return '-'
}

/**
 * 绑定套餐展示文案：套餐名 + ID；未绑定时统一显示「所有套餐」
 * @returns {{ isEmpty: boolean, name: string, id: string }}
 */
export function packageDisplay(record) {
    const r = record || {}
    const name = r.packageName || ''
    const id = r.packageId || ''
    if (!name && !id) return { isEmpty: true, name: '所有套餐', id: '' }
    return { isEmpty: false, name: name || id, id: id && name ? id : '' }
}

/**
 * 套餐售价展示（分 → 元）
 * @param {*} price 后端为 int64 分
 * @param {string} currency 'CNY' | 'USD'
 * @param {boolean} blankAsUnconfigured 是否把 0 视为「未配置」（仅售 USD 按 §8.2-4 口径）
 */
export function formatPackagePrice(price, currency, blankAsUnconfigured = false) {
    if (price === null || price === undefined || price === '') {
        return blankAsUnconfigured ? '未配置' : '-'
    }
    const n = Number(price)
    if (!Number.isFinite(n)) return blankAsUnconfigured ? '未配置' : '-'
    if (blankAsUnconfigured && n === 0) return '未配置'
    return formatCouponAmount(n, currency)
}

/**
 * 区域定价（海外）摘要 —— 卡券表单套餐信息区的只读展示。
 *
 * 口径与套餐配置列表一致（`packageManage/packageConfig/index.vue` 的「区域定价（海外）」列）：
 *   未配置（默认价 <= 0 且无国家覆盖）→ `未配置`
 *   有默认价 → `默认 $X`
 *   有国家覆盖 → 追加 `覆盖 N 国（US $X、JP $Y 等）`，最多预览 3 个
 *
 * 入参结构（后端 `RegionalPriceConfig`，单位均为分）：
 *   { templateId?, defaultPriceUsd, overrides?: [{ countryCode, priceUsd }] }
 */
export function formatRegionalPricing(cfg) {
    const defaultPrice = Number(cfg?.defaultPriceUsd) || 0
    const overrides = Array.isArray(cfg?.overrides) ? cfg.overrides : []
    if (defaultPrice <= 0 && overrides.length === 0) return '未配置'

    const parts = []
    if (defaultPrice > 0) {
        parts.push(`默认 ${formatCouponAmount(defaultPrice, 'USD')}`)
    }
    if (overrides.length > 0) {
        const preview = overrides
            .slice(0, 3)
            .map((o) => `${o.countryCode} ${formatCouponAmount(o.priceUsd, 'USD')}`)
            .join('、')
        parts.push(`覆盖 ${overrides.length} 国（${preview}${overrides.length > 3 ? ' 等' : ''}）`)
    }
    return parts.join(' · ')
}

// ==================== 名称多语言（v2.29）====================

// 语言总数与多语言组件共用同一份清单（components/multilingual/language.json），避免两处漂移
export const COUPON_LANGUAGE_TOTAL = languageList.length

/**
 * 解析后端回传的 languageName（JSON 字符串）为对象。
 *
 * 存量数据可能为 NULL / 空串 / 脏 JSON，一律**降级**为 `{ 1: fallbackName }`：
 * 中文默认名恒存在，故按钮最小显示 `(1/16)`，不会误报 0。
 */
export function parseCouponLanguageName(raw, fallbackName = '') {
    let parsed = {}
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        parsed = raw
    } else if (typeof raw === 'string' && raw.trim()) {
        try {
            const value = JSON.parse(raw)
            if (value && typeof value === 'object' && !Array.isArray(value)) parsed = value
        } catch { /* 脏 JSON 走降级 */ }
    }

    const cleaned = {}
    for (const [code, value] of Object.entries(parsed)) {
        if (typeof value === 'string' && value.trim()) cleaned[code] = value.trim()
    }
    if (fallbackName && !cleaned['1']) cleaned['1'] = fallbackName
    return cleaned
}

/** 已配置语言数（值 trim 后非空的键数）；中文默认名必填，故最小为 1 */
export function countConfiguredLanguages(languageName) {
    return Object.values(languageName || {}).filter((v) => typeof v === 'string' && v.trim()).length
}

// ==================== 纯判定 / 归一化 ====================

function isBlank(v) {
    return v === null || v === undefined || v === ''
}

/**
 * 金额「有值」判定：非空且 > 0。
 * 后端对所有金额都要求 > 0，因此 0 只可能表示「未配置」，一律不作为展示值。
 */
function hasAmount(v) {
    if (isBlank(v)) return false
    const n = Number(v)
    return Number.isFinite(n) && n > 0
}

/**
 * 券码归一化：只做 trim + 大写，**不校验字符集**。
 * 字符集（排除易混淆的 I L O 0 1）由后端生成侧保证，合法性也由后端判；
 * 前端这次转换只是体验层，后端仍会归一化。
 * null / undefined / 非字符串 → ''（不抛错）
 */
export function normalizeCouponCode(code) {
    if (code === null || code === undefined) return ''
    return String(code).trim().toUpperCase()
}

/**
 * 是否兑换券（后端回传的类型可能是字符串，用 Number 宽松处理）
 */
export function isExchangeCoupon(couponType) {
    return Number(couponType) === 1
}

/**
 * 兑换券未绑套餐 → true（需拦截）
 *
 * 判定基准是**本次提交后的券类型**，不是库里的原类型。
 * 注意宽松输入：`'1'` 字符串、`null`、`undefined` 都要正确处理——
 * 用 `=== 1` 直接比会静默放行。
 */
export function isExchangeWithoutPackage(couponType, packageId) {
    return isExchangeCoupon(couponType) && (isBlank(packageId) || !String(packageId).trim())
}

/**
 * 金额校验：空值合法（选填字段留空 = 不限），有值必须 > 0
 *
 * 为什么需要它：a-input-number 的 `:min` 只防步进，手输 0 / 负数仍能进来。
 * 「留空」与「填 0」语义完全不同——留空 = 后端落 NULL = 不限；填 0 后端直接拒。
 */
export function isBlankOrPositiveAmount(v) {
    if (isBlank(v)) return true
    const n = Number(v)
    return Number.isFinite(n) && n > 0
}

/**
 * 折扣券「最高抵扣」payload 片段：留空不出现该键（不是 0）
 *
 * ⚠️ 刻意**不做**「同填同空」——那对满减券的「满 X 减 Y」成对规则成立，
 * 对单值上限不成立：只做国内业务只填 CNY 是合法的。
 * 填 0 的情况交给 isBlankOrPositiveAmount 的表单规则拦，本函数不静默丢弃。
 *
 * @returns {{maxDiscountCny?: number, maxDiscountUsd?: number}}
 */
export function buildMaxDiscount(isDiscount, cny, usd) {
    const out = {}
    if (!isDiscount) return out
    if (!isBlank(cny)) out.maxDiscountCny = toFen(cny)
    if (!isBlank(usd)) out.maxDiscountUsd = toFen(usd)
    return out
}

/**
 * 元 → 分（后端全部金额字段单位为分）
 * 空值 / 非数字 → undefined
 */
export function toFen(yuan) {
    if (isBlank(yuan)) return undefined
    const n = Number(yuan)
    if (!Number.isFinite(n)) return undefined
    return Math.round(n * 100)
}

/**
 * 手动录入的发放目标归一化：按 \n 切分 → trim → 去空行 → 去重（保序）
 * @returns {string[]}
 */
export function parseIssueTargets(text) {
    if (text === null || text === undefined) return []
    return String(text)
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '')
        .filter((line, index, arr) => arr.indexOf(line) === index)
}
