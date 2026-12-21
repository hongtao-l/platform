// 套餐投放中心公共常量

// 投放区域单元
export const AREA_OPTIONS = [
    { label: '国内', value: 1 },
    { label: '海外', value: 2 },
]

// 常用国家/地区（ISO alpha-2）
export const COUNTRY_OPTIONS = [
    { label: '中国大陆 CN', value: 'CN' },
    { label: '中国香港 HK', value: 'HK' },
    { label: '中国台湾 TW', value: 'TW' },
    { label: '美国 US', value: 'US' },
    { label: '日本 JP', value: 'JP' },
    { label: '韩国 KR', value: 'KR' },
    { label: '新加坡 SG', value: 'SG' },
    { label: '马来西亚 MY', value: 'MY' },
    { label: '泰国 TH', value: 'TH' },
    { label: '越南 VN', value: 'VN' },
    { label: '印尼 ID', value: 'ID' },
    { label: '菲律宾 PH', value: 'PH' },
    { label: '印度 IN', value: 'IN' },
    { label: '英国 GB', value: 'GB' },
    { label: '德国 DE', value: 'DE' },
    { label: '法国 FR', value: 'FR' },
    { label: '意大利 IT', value: 'IT' },
    { label: '西班牙 ES', value: 'ES' },
    { label: '荷兰 NL', value: 'NL' },
    { label: '加拿大 CA', value: 'CA' },
    { label: '澳大利亚 AU', value: 'AU' },
    { label: '巴西 BR', value: 'BR' },
    { label: '墨西哥 MX', value: 'MX' },
    { label: '俄罗斯 RU', value: 'RU' },
    { label: '阿联酋 AE', value: 'AE' },
]

// 商城位策略状态
export const MALL_STATUS_OPTIONS = [
    { label: '草稿', value: 1, color: 'default' },
    { label: '投放中', value: 2, color: 'green' },
    { label: '已暂停', value: 3, color: 'orange' },
    { label: '已结束', value: 4, color: 'default' },
]

// 活动位策略状态
export const ACTIVITY_STATUS_OPTIONS = [
    { label: '草稿', value: 1, color: 'default' },
    { label: '进行中', value: 2, color: 'green' },
    { label: '已暂停', value: 3, color: 'orange' },
    { label: '已结束', value: 4, color: 'default' },
    { label: '已过期', value: 5, color: 'red' },
]

export function statusMeta(list, status) {
    return list.find((s) => s.value === status) || { label: '未知', color: 'default' }
}

// 由区域 + 国家生成规则可选的投放单元
export function buildUnitOptions(areas = [], countries = []) {
    const units = []
    ;(areas || []).forEach((a) => {
        const hit = AREA_OPTIONS.find((o) => o.value === a)
        if (hit) units.push({ label: hit.label, value: a === 1 ? 'domestic' : 'overseas' })
    })
    ;(countries || []).forEach((c) => {
        const hit = COUNTRY_OPTIONS.find((o) => o.value === c)
        units.push({ label: hit ? hit.label : c, value: c })
    })
    return units
}

// 投放单元展示文案
export function unitLabel(unit) {
    if (unit === 'domestic') return '国内'
    if (unit === 'overseas') return '海外'
    const hit = COUNTRY_OPTIONS.find((o) => o.value === unit)
    return hit ? hit.label : unit
}

// 时间戳（秒）转展示
export function fmtTime(ts) {
    if (!ts) return '-'
    const d = new Date(ts * 1000)
    const pad = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// 分群列表 → 下拉选项（/user/segment/list 返回 { name, code }）
export function segmentOptions(list = []) {
    return (list || []).map((s) => ({ label: s.name, value: s.code }))
}

// 下拉选项按分类分组（原型 ⑭：地址 / 模版下拉按分类 <optgroup> 分组）
// 入参每项需带 group（分类名），无分类归入「未分类」并垫底
export function groupOptions(list = []) {
    const map = new Map()
    ;(list || []).forEach((o) => {
        const key = o.group || '未分类'
        if (!map.has(key)) map.set(key, [])
        map.get(key).push(o)
    })
    const groups = [...map.entries()].map(([label, options]) => ({ label, options }))
    const uncategorized = groups.findIndex((g) => g.label === '未分类')
    if (uncategorized > 0) groups.push(groups.splice(uncategorized, 1)[0])
    return groups
}
