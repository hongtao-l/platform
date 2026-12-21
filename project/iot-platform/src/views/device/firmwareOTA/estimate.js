// OTA 任务「全部设备 / 指定区域」预估覆盖设备数（纯函数，便于单测）

// 归一化字符串数组：去首尾空白、丢弃空项、按首次出现顺序去重
function normalizeList(list) {
    if (!Array.isArray(list)) return []
    const result = []
    const seen = new Set()
    list.forEach(item => {
        const value = String(item ?? '').trim()
        if (!value || seen.has(value)) return
        seen.add(value)
        result.push(value)
    })
    return result
}

// shouldEstimateDeviceCount 是否需要调用预估接口：
// 仅范围 1（全部设备）/ 2（指定区域）；已选产品；指定版本时必须已选版本；指定区域时必须已选国家码
export function shouldEstimateDeviceCount(form = {}) {
    const scope = Number(form.upgradeScopeType)
    if (scope !== 1 && scope !== 2) return false
    if (!form.productId) return false
    if (Number(form.upgradeFirmwareVersionType) === 1 && normalizeList(form.specifyFirmwareVersion).length === 0) {
        return false
    }
    if (scope === 2 && normalizeList(form.specifyCountry).length === 0) {
        return false
    }
    return true
}

// buildEstimateDeviceCountPayload 构造预估接口请求体
export function buildEstimateDeviceCountPayload(form = {}) {
    const scope = Number(form.upgradeScopeType)
    const firmwareVersionType = Number(form.upgradeFirmwareVersionType) || 0
    return {
        productId: form.productId,
        upgradeScopeType: scope,
        upgradeFirmwareVersionType: firmwareVersionType,
        specifyFirmwareVersion: firmwareVersionType === 1 ? normalizeList(form.specifyFirmwareVersion) : [],
        specifyCountry: scope === 2 ? normalizeList(form.specifyCountry) : [],
    }
}

// formatEstimateDeviceCountText 生成「待升级设备」下方的展示文案
export function formatEstimateDeviceCountText({ visible = false, loading = false, error = false, count = 0 } = {}) {
    if (!visible) return ''
    if (loading) return '预估覆盖设备：查询中…'
    if (error) return '预估覆盖设备：获取失败'
    return `预估覆盖设备：${Number(count) || 0} 台`
}
