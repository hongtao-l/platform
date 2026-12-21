// 辨识标签展示映射：1=平台（红），2=企业（蓝）
// color 为 antdv-next a-tag 预设色名（red/blue），非 element-plus 的 type（danger/primary）
export const IDENTIFY_TAG_MAP = {
    1: { label: '平台', color: 'red' },   // 红
    2: { label: '企业', color: 'blue' },  // 蓝
}

// 渲染辨识标签组：仅菜单类型节点（menuType===2）且非空才返回标签数组，否则返回空数组
export function renderIdentifyTags(row) {
    if (row.menuType !== 2 || !Array.isArray(row.identifyTags) || !row.identifyTags.length) {
        return []
    }
    return row.identifyTags.map(tag => IDENTIFY_TAG_MAP[tag] || { label: String(tag), color: 'default' })
}
