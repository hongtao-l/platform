/**
 * 创建产品页「产品类目」级联选择器的纯函数助手。
 *
 * 业务约束：产品类目**必须选择子节点**（叶子节点）——父级类目只作为下钻路径存在。
 *
 * ⚠️ 实现要点（已核对 antdv-next 1.5.2 / @v-c/cascader 1.1.2 源码）：
 * `@v-c/cascader` 的 `OptionList/Column.js` 中 `triggerOpenPath()` 对 disabled 选项**直接 return**，
 * 即「父节点置 disabled」会让该节点**无法展开**，用户永远下钻不到叶子，级联会彻底不可用。
 * 正确做法是**不置 disabled**：只要不传 `change-on-select`，`List.js#isSelectable` 为
 * `!optionDisabled && (isLeaf || changeOnSelect || multiple)`，父节点天然不可选中、只能展开。
 * 「必须选叶子」由「级联原生行为 + 表单 validator + 后端 addProduct/updateProduct 强校验」三层保证。
 */

/**
 * 类目树 → a-cascader 选项。
 *
 * 只保留 `id / name / isLeaf / children`；**刻意不设置 disabled**（见文件头说明）。
 * 叶子判定以 children 是否为空为准（等价于后端的 isLeaf）。
 *
 * @param {Array} tree 后端 /iot/category/tree 返回的树
 * @returns {Array} cascader options
 */
export function buildCascaderOptions(tree) {
  return (tree || []).map((node) => {
    const children = buildCascaderOptions(node.children)
    return {
      id: node.id,
      name: node.name,
      isLeaf: children.length === 0,
      children,
    }
  })
}

/**
 * 类目树 → Map<节点 id, 从根到该节点的 id 路径>，用于编辑产品时回显级联路径。
 *
 * @param {Array} tree 类目树
 * @param {Array<number>} [prefix] 递归用前缀路径
 * @returns {Map<number, Array<number>>}
 */
export function buildIdPathMap(tree, prefix = []) {
  const map = new Map()
  for (const node of tree || []) {
    if (!node) continue
    const path = [...prefix, node.id]
    map.set(node.id, path)
    for (const [id, p] of buildIdPathMap(node.children, path)) {
      map.set(id, p)
    }
  }
  return map
}

/**
 * 判断某类目 id 在树中是否为叶子节点。
 *
 * 用于表单提交前的兜底校验：防止存量产品挂在「已经变成父节点」的类目上被直接提交。
 * id 不在树中（例如类目已被删除）同样返回 false。
 *
 * @param {Array} tree 类目树
 * @param {number} id 类目 id
 * @returns {boolean}
 */
export function isLeafCategory(tree, id) {
  if (!id) return false
  for (const node of tree || []) {
    if (!node) continue
    if (node.id === id) return !(node.children || []).length
    if (isLeafCategory(node.children, id)) return true
  }
  return false
}
