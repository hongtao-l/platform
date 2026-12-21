// OTA 任务「指定设备」License 输入解析与确认文案（纯函数，便于单测）

// 确认框最多展示的非法 License 数量，超出折叠为「等共 N 个」
const MAX_CONFIRM_LICENSE_COUNT = 20

// parseLicenseInput 按行解析 License：去首尾空白、丢弃空行、按首次出现顺序去重
export function parseLicenseInput(text) {
    if (!text) return []
    const result = []
    const seen = new Set()
    text.split('\n').forEach(line => {
        const license = line.trim()
        if (!license || seen.has(license)) return
        seen.add(license)
        result.push(license)
    })
    return result
}

// buildInvalidLicenseConfirm 生成确认框文案：仅列非法 License，超出上限折叠
export function buildInvalidLicenseConfirm(invalidLicenses = [], validCount = 0) {
    const total = invalidLicenses.length
    const shown = invalidLicenses.slice(0, MAX_CONFIRM_LICENSE_COUNT).join('、')
    const licenseText = total > MAX_CONFIRM_LICENSE_COUNT ? `${shown} 等共 ${total} 个` : shown
    return {
        summary: `以下 ${total} 个 License 不属于所选产品，继续创建将仅对 ${validCount} 个合法 License 生效，非法 License 不计入覆盖设备数。`,
        licenseText,
    }
}
