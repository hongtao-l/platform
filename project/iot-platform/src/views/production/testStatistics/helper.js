// 产测统计列表页的列定义与纯展示逻辑
// 抽成独立模块的目的：分组表头 + 「台数 / 次数」双口径是易回归点（父列无 width 会丢 scroll.x，
// 次数次行漏字段会恒显示 0 且不报错），用单测锁住结构比在组件里目测更可靠。

/**
 * 递归累加叶子列宽。
 * 分组表头（children）的父列没有 width，宽度只落在叶子列上；若只按顶层 reduce，
 * 两组共 800+px 会凭空丢失，导致有 fixed 列时 `scroll.x` 偏小、固定列错位。
 */
export function sumLeafWidth(cols) {
  return (cols || []).reduce((sum, col) => {
    if (col?.children?.length) return sum + sumLeafWidth(col.children)
    return sum + (col?.width || 0)
  }, 0)
}

/** 次数次行文案：主值是按设备去重的台数，次行是不去重的次数（不做任何换算） */
export function testTimesText(n) {
  return `共 ${n ?? 0} 次测试`
}
export function passTimesText(n) {
  return `共 ${n ?? 0} 次通过`
}
export function failTimesText(n) {
  return `共 ${n ?? 0} 次失败`
}

/**
 * 列表列定义。
 * 关键约束（见 herness 页面设计 §5.3）：
 * - 分组表头用 children（不使用列子组件写法）；父列不设 width
 * - 无 #bodyCell 分支的纯数据列必须给 dataIndex，否则 antdv-next 读 record[undefined] 静默空白
 */
export function buildColumns(isPlatform) {
  const cols = [
    { key: 'testAccount', title: '产测账号', width: 160 },
    { key: 'date', title: '日期', width: 120, align: 'center' },
    {
      key: 'burnGroup',
      title: '烧号（按台）',
      align: 'center',
      children: [
        { key: 'burnSuccessCount', dataIndex: 'burnSuccessCount', title: '烧号成功数', width: 110, align: 'center' },
        { key: 'burnFailCount', dataIndex: 'burnFailCount', title: '烧号失败数', width: 110, align: 'center' },
      ],
    },
    {
      key: 'testGroup',
      title: '测试（按设备去重）',
      align: 'center',
      children: [
        { key: 'testDeviceCount', title: '测试设备数', width: 120, align: 'center' },
        { key: 'passDeviceCount', title: '通过设备数', width: 120, align: 'center' },
        { key: 'failDeviceCount', title: '失败设备数', width: 120, align: 'center' },
        { key: 'devicePassRate', dataIndex: 'devicePassRate', title: '设备通过率', width: 110, align: 'center' },
      ],
    },
  ]
  if (isPlatform) {
    cols.push({ key: 'company', title: '所属企业', width: 180 })
  }
  cols.push({ key: 'action', title: '操作', width: 110, align: 'center', fixed: 'right' })
  return cols
}
