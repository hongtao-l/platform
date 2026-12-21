// OTA 区域分组三级联动（大区 → 次区域 → 国家）纯函数，便于单测

// 归一化接口返回的三级树数据
export function normalizeAreaTree(list) {
    if (!Array.isArray(list)) return []
    return list.map(item => ({
        code: item.code,
        name: item.name,
        childList: normalizeAreaTree(item.childList),
    }))
}

// 收集全部叶子国家码（保持树遍历顺序）
export function collectCountryCodes(tree) {
    const codes = []
    const walk = (list) => {
        ;(list || []).forEach(item => {
            const children = item.childList || []
            if (children.length) {
                walk(children)
            } else if (item.code) {
                codes.push(item.code)
            }
        })
    }
    walk(tree)
    return codes
}

// 收集有子节点的节点 code（大区 + 次区域），用于树默认展开
export function collectExpandableKeys(tree) {
    const keys = []
    const walk = (list) => {
        ;(list || []).forEach(item => {
            const children = item.childList || []
            if (children.length) {
                keys.push(item.code)
                walk(children)
            }
        })
    }
    walk(tree)
    return keys
}

// 由勾选 keys 反推国家码数组：勾选父级（大区/次区域）时展开其下全部国家叶子
export function resolveSelectedCountryCodes(checkedKeys, tree) {
    const keySet = new Set(Array.isArray(checkedKeys) ? checkedKeys : [])
    const result = []
    const seen = new Set()
    const pushCode = (code) => {
        if (!code || seen.has(code)) return
        seen.add(code)
        result.push(code)
    }
    const collectLeaves = (node) => {
        const children = node.childList || []
        if (!children.length) {
            pushCode(node.code)
            return
        }
        children.forEach(collectLeaves)
    }
    const walk = (node) => {
        const children = node.childList || []
        if (!children.length) {
            if (keySet.has(node.code)) pushCode(node.code)
            return
        }
        if (keySet.has(node.code)) {
            // 父级全选：直接收集其下全部国家叶子
            collectLeaves(node)
            return
        }
        children.forEach(walk)
    }
    ;(tree || []).forEach(walk)
    return result
}

// 由已选国家码计算树的受控勾选状态：全选父级 → checkedKeys；部分选中父级 → halfCheckedKeys
export function calcRegionCheckState(countryCodes, tree) {
    const selected = new Set(Array.isArray(countryCodes) ? countryCodes : [])
    const checked = new Set()
    const halfChecked = new Set()
    const walk = (node) => {
        const children = node.childList || []
        if (!children.length) {
            const isSelected = selected.has(node.code)
            if (isSelected) checked.add(node.code)
            return { checkedCount: isSelected ? 1 : 0, total: 1 }
        }
        let checkedCount = 0
        let total = 0
        children.forEach(child => {
            const state = walk(child)
            checkedCount += state.checkedCount
            total += state.total
        })
        if (total > 0 && checkedCount === total) {
            checked.add(node.code)
        } else if (checkedCount > 0) {
            halfChecked.add(node.code)
        }
        return { checkedCount, total }
    }
    ;(tree || []).forEach(walk)
    return { checkedKeys: [...checked], halfCheckedKeys: [...halfChecked] }
}

// 解析后端返回的国家码（历史任务可能是 JSON 字符串，也可能已是数组）
export function parseRegionCodes(raw) {
    if (Array.isArray(raw)) {
        return raw
            .map(item => (item && typeof item === 'object' ? item.code : item))
            .filter(code => typeof code === 'string' && code !== '')
    }
    if (typeof raw !== 'string' || !raw.trim()) return []
    try {
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        return parsed
            .map(item => (item && typeof item === 'object' ? item.code : item))
            .filter(code => typeof code === 'string' && code !== '')
    } catch {
        return []
    }
}

// 历史任务仅选了国内省份（无国家码）时，按「国内精确到中国」回显 CN
export function resolveRegionCountryCodes(countryRaw, provinceRaw) {
    const countryCodes = parseRegionCodes(countryRaw)
    if (countryCodes.length) return countryCodes
    if (parseRegionCodes(provinceRaw).length) return ['CN']
    return []
}

// 已选国家码 → 只读树数据（只保留已选分支：大区 → 次区域 → 国家），用于查看区域弹窗 a-tree
export function buildSelectedRegionTree(countryCodes, tree) {
    const selected = new Set(Array.isArray(countryCodes) ? countryCodes : [])
    const found = new Set()

    const filterNodes = (list) => {
        const result = []
        ;(list || []).forEach(node => {
            const children = node.childList || []
            if (!children.length) {
                if (selected.has(node.code)) {
                    found.add(node.code)
                    result.push({ code: node.code, name: node.name, childList: [] })
                }
                return
            }
            const filteredChildren = filterNodes(children)
            if (filteredChildren.length) {
                result.push({ code: node.code, name: node.name, childList: filteredChildren })
            }
        })
        return result
    }

    const rootNodes = filterNodes(tree)
    const unknown = [...selected].filter(code => !found.has(code))
    if (unknown.length) {
        rootNodes.push({
            code: '__ungrouped__',
            name: '未分组',
            childList: unknown.map(code => ({ code, name: code, childList: [] })),
        })
    }
    return rootNodes
}
