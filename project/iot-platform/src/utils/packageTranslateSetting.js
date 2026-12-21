/**
 * 套餐多语言 AI 翻译设置（原型「⚙ 翻译设置」弹窗）
 *
 * 落库：后端通用设置表 sys_setting（setting_key='package_translate'），
 * 接口：GET /promo/package/translateSetting、PUT /promo/package/translateSetting。
 *
 * 本文件是前端缓存层：
 *   - getTranslateSetting()  同步返回缓存值（未加载过则为默认值），供模板 v-model / maxlength 直接取用；
 *   - loadTranslateSetting() 异步拉后端刷新缓存（失败保留缓存，静默降级，不阻塞主流程）；
 *   - saveTranslateSetting() 写后端，成功后才更新缓存，失败抛出由调用方提示。
 * 这样组件模板不用改成异步取值，抽屉/标签弹窗打开时也总能拿到最新配置。
 */
import {
    getPackageTranslateSetting,
    savePackageTranslateSetting,
} from '@/api/packages/packageTranslate.js'

export const DEFAULT_TRANSLATE_SETTING = {
    name: 30,   // 套餐名称
    label: 20,  // 套餐标签
    desc: 24,   // 套餐描述标签
    sub: 50,    // 订阅文案
    auto: true, // 新增标签时默认勾选「自动生成多语言」
}

// 译文长度上限可配置区间，与后端校验保持一致
const MIN_LEN = 4
const MAX_LEN = 200

let cache = { ...DEFAULT_TRANSLATE_SETTING }
let loading = null

function clampLen(value, fallback) {
    const n = Number(value)
    if (!Number.isFinite(n) || n <= 0) return fallback
    return Math.max(MIN_LEN, Math.min(MAX_LEN, Math.round(n)))
}

function normalize(setting) {
    return {
        name: clampLen(setting?.name, DEFAULT_TRANSLATE_SETTING.name),
        label: clampLen(setting?.label, DEFAULT_TRANSLATE_SETTING.label),
        desc: clampLen(setting?.desc, DEFAULT_TRANSLATE_SETTING.desc),
        sub: clampLen(setting?.sub, DEFAULT_TRANSLATE_SETTING.sub),
        auto: setting?.auto === undefined ? DEFAULT_TRANSLATE_SETTING.auto : !!setting.auto,
    }
}

// 接口返回的语义字段 → 前端短字段
function fromApi(res) {
    const data = res?.data || {}
    return normalize({
        name: data.nameMaxLen,
        label: data.labelMaxLen,
        desc: data.descLabelMaxLen,
        sub: data.subCopyMaxLen,
        auto: data.autoTranslateOnAdd,
    })
}

/** 同步取当前翻译设置（缓存值，未加载过为默认值） */
export function getTranslateSetting() {
    return { ...cache }
}

/**
 * 从后端加载翻译设置并刷新缓存
 * @param {{ force?: boolean }} options force=true 时忽略进行中的请求重新拉取
 * @returns {Promise<object>} 最新设置（失败时返回当前缓存）
 */
export function loadTranslateSetting(options = {}) {
    if (loading && !options.force) return loading
    loading = getPackageTranslateSetting()
        .then((res) => {
            // 业务失败（未登录/接口异常）时保留当前缓存，避免把配置冲成默认值
            if (res && ![0, 200].includes(res.code)) return { ...cache }
            cache = fromApi(res)
            return { ...cache }
        })
        .catch(() => ({ ...cache }))
        .finally(() => {
            loading = null
        })
    return loading
}

/**
 * 保存翻译设置到后端，成功后更新缓存
 * @returns {Promise<object>} 保存后的设置
 */
export async function saveTranslateSetting(next) {
    const setting = normalize(next)
    const res = await savePackageTranslateSetting({
        nameMaxLen: setting.name,
        labelMaxLen: setting.label,
        descLabelMaxLen: setting.desc,
        subCopyMaxLen: setting.sub,
        autoTranslateOnAdd: setting.auto,
    })
    // request 层对业务错误只弹提示不抛异常，这里补一次判定，避免把保存失败当成成功
    if (res && ![0, 200].includes(res.code)) {
        throw new Error(res.msg || '保存翻译设置失败')
    }
    cache = setting
    return { ...cache }
}
