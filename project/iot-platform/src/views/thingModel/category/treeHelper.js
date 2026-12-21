/**
 * IOT类目树页面的纯函数助手。
 * 抽成独立模块是为了可单测（不依赖组件实例 / 不依赖 antdv-next）。
 *
 * ⚠️ 本模块的统一约定：**绝不向 antdv-next 的树组件输出空的 children 数组**。
 * 空数组是 truthy，会让「叶子行」也渲染出一个点了没反应的展开箭头，详见 stripEmptyChildren。
 */

/**
 * 剔除空的 children 数组，产出适合 a-table 直接渲染的树。
 *
 * ⚠️ **必须「删掉 children 键」，而不是留一个空数组** —— 这是 antdv-next 的一个硬约束：
 *
 *     // @v-c/table/dist/hooks/useRowInfo.js:15-18
 *     const hasNestChildren = computed(() => {
 *       const mergedRecord = unref(record);
 *       return !!(tableContext.childrenColumnName && mergedRecord?.[tableContext.childrenColumnName]);
 *     });
 *     // @v-c/table/dist/Body/BodyRow.js:23  → 把它交给 expandable
 *     expandable: hasNestChildren.value,
 *     // @v-c/table/dist/utils/expandUtil.js:4-6  → expandable 为真才渲染真箭头，否则渲染占位 span
 *     if (!expandable) return createVNode("span", { class: clsx(expandClassName, prefixCls + "-row-spaced") }, null);
 *
 * 判定用的是 **truthiness**：空数组为真 → 叶子被当成「有子节点」→ 渲染展开箭头；
 * 点开又没有任何子行，表现为「每行都有箭头、点了没反应」。删掉键后为 undefined → 渲染占位 span。
 *
 * @param {Array} tree 类目树（来自 GET /iot/category/tree，叶子节点的 children 为 []）
 * @returns {Array} 叶子节点不再带 children 键的新树
 */
export function stripEmptyChildren(tree) {
  return (tree || [])
    .filter(Boolean)
    .map((node) => {
      const next = { ...node }
      const children = stripEmptyChildren(node.children)
      if (children.length) next.children = children
      else delete next.children
      return next
    })
}

/**
 * 收集树中「有子节点」的节点 ID（先序）。
 *
 * 用于「全部展开 / 全部收起」：只有这些行存在展开态；
 * 叶子行没有展开态，把它们的 ID 塞进 expandedRowKeys 没有意义
 * （antd 会忽略，但会让「是否已全部展开」的判断失真）。
 *
 * @param {Array} tree 类目树
 * @returns {Array<number>} 可展开节点的 ID
 */
export function collectExpandableIds(tree) {
  const ids = []
  const walk = (list) => {
    for (const node of list || []) {
      if (!node) continue
      const children = node.children || []
      if (!children.length) continue
      ids.push(node.id)
      walk(children)
    }
  }
  walk(tree)
  return ids
}

/**
 * 类目树 → a-tree-select 需要的 { value, title, children } 结构。
 *
 * excludeId 指定的节点及其整棵子树会被剔除：编辑类目时用来避免
 * 「把类目挂到自身或自身的子孙下」（后端另有防环校验兜底）。
 *
 * 叶子节点**不输出 children 键**，理由同 stripEmptyChildren
 * （空数组会让 tree-select 的叶子也带一个展开箭头）。
 *
 * @param {Array} tree 类目树
 * @param {number} [excludeId] 需要剔除的节点 ID（含其子树）
 * @returns {Array} tree-select 的 treeData
 */
export function toTreeSelectData(tree, excludeId) {
  return (tree || [])
    .filter((node) => node && node.id !== excludeId)
    .map((node) => {
      const item = { value: node.id, title: node.name }
      const children = toTreeSelectData(node.children, excludeId)
      if (children.length) item.children = children
      return item
    })
}

/**
 * 判断节点是否为叶子（无子节点）。
 * 后端已返回 isLeaf，这里统一做一次兜底：缺失时按 children 推导。
 *
 * @param {Object} node 类目节点
 * @returns {boolean}
 */
export function isLeafNode(node) {
  if (!node) return false
  if (typeof node.isLeaf === 'boolean') return node.isLeaf
  return !(node.children || []).length
}
