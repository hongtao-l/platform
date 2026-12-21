import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'

// 本用例锁死的缺陷：首页看板 6 张图表卡片的标题全部不显示。
// 根因：卡片标题写成了 `<template #header>`，而 antdv-next 的 a-card **没有 header 插槽**。
//   证据：node_modules/antdv-next/dist/card/Card.js
//     L79  `const title = getSlotPropsFnRun(slots, props, "title")`
//     L112 `if (title || extra || tabs) { ... }`  ← 只有 title/extra/tabs 才会渲染 head
//   a-card 支持的插槽只有 default / title / extra / cover / actions /
//   tabContentRender / tabLabelRender / tabBarExtraContent
//   （可复核 node_modules/antdv-next/web-types.json L1837-1866 的 slots 列表）
//   写了不存在的插槽 Vue **不报错、静默丢弃**，卡片只剩图表没有标题，
//   所以只能靠护栏把「无效插槽」钉住，而不是等运行时发现。
//
// 实现说明：必须走 SFC AST，不能用「在 <a-card>…</a-card> 文本区间里搜 #header」的粗匹配——
//   a-card 内部常嵌 a-collapse-panel（其 #header 是合法插槽），文本区间匹配会把它们误判为违规
//   （实测 order/old/added/index.vue、order/old_manage/added/index.vue 即被误伤）。

const SRC_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

const NODE_ELEMENT = 1
const NODE_DIRECTIVE = 7

/** a-card 真正支持的插槽（依据 antdv-next web-types.json 的 slots 列表） */
const CARD_ALLOWED_SLOTS = new Set([
  'default',
  'title',
  'extra',
  'cover',
  'actions',
  'tabContentRender',
  'tabLabelRender',
  'tabBarExtraContent',
])

/** 取元素上 `<template #xxx>` / `v-slot:xxx` 的插槽名；非插槽 template 返回 undefined */
function slotNameOf(node) {
  if (node.type !== NODE_ELEMENT || node.tag !== 'template') return undefined
  for (const prop of node.props || []) {
    if (prop.type === NODE_DIRECTIVE && prop.name === 'slot') {
      // `#header` / `v-slot:header` → 静态 arg；`#[name]` → 动态 arg（无 content）
      return prop.arg && prop.arg.content !== undefined ? prop.arg.content : '<dynamic>'
    }
  }
  return undefined
}

function walkElements(node, cb) {
  if (!node || typeof node !== 'object') return
  if (node.type === NODE_ELEMENT) cb(node)
  for (const child of node.children || []) walkElements(child, cb)
}

/**
 * 扫描模板 AST，返回 a-card 上「无效插槽」违规列表。
 * @param {object} ast SFC template AST 根节点
 * @returns {string[]} 形如 `a-card > #header` 的违规说明（空数组 = 通过）
 */
export function findInvalidCardSlotsFromAst(ast) {
  const violations = []
  walkElements(ast, (node) => {
    if (node.tag !== 'a-card') return
    for (const child of node.children || []) {
      const slot = slotNameOf(child)
      if (slot !== undefined && !CARD_ALLOWED_SLOTS.has(slot)) {
        violations.push(`a-card > #${slot}`)
      }
    }
  })
  return violations
}

/**
 * 扫描一份 SFC 源码。
 * @returns {{ violations: string[], parseError: string|null, cardCount: number, slots: string[] }}
 */
export function scanSfc(source, filename = 'unknown.vue') {
  let descriptor
  try {
    descriptor = parse(source, { filename }).descriptor
  } catch (e) {
    return { violations: [], parseError: e.message, cardCount: 0, slots: [] }
  }
  if (!descriptor.template || !descriptor.template.ast) {
    return { violations: [], parseError: null, cardCount: 0, slots: [] }
  }
  const ast = descriptor.template.ast
  const slots = []
  let cardCount = 0
  walkElements(ast, (node) => {
    if (node.tag !== 'a-card') return
    cardCount += 1
    for (const child of node.children || []) {
      const slot = slotNameOf(child)
      if (slot !== undefined) {
        slots.push(slot)
      }
    }
  })
  return { violations: findInvalidCardSlotsFromAst(ast), parseError: null, cardCount, slots }
}

function walkVueFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '__tests__') continue
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walkVueFiles(full, out)
    else if (entry.endsWith('.vue')) out.push(full)
  }
  return out
}

const SFC = (inner) => `<template>\n${inner}\n</template>\n`

describe('scanSfc 检测器自检（植入缺陷必须被识别，否则护栏是假的）', () => {
  it('a-card 上的 #header 会被判违规（这正是本次缺陷）', () => {
    const bad = SFC('<a-card variant="borderless"><template #header><span>标题</span></template><div/></a-card>')
    expect(scanSfc(bad).violations).toEqual(['a-card > #header'])
  })

  it('a-card 上的 #title 不违规', () => {
    const good = SFC('<a-card variant="borderless"><template #title><span>标题</span></template><div/></a-card>')
    expect(scanSfc(good).violations).toEqual([])
  })

  it('a-card 内部 a-collapse-panel 的 #header 不违规（合法用法，不得误伤）', () => {
    const nested = SFC(`<a-card><a-collapse><a-collapse-panel key="1"><template #header><div>展开</div></template><p/></a-collapse-panel></a-collapse></a-card>`)
    const r = scanSfc(nested)
    expect(r.violations).toEqual([])
    expect(r.cardCount).toBe(1)
    expect(r.slots).toEqual([]) // #header 属于 collapse-panel，不是 a-card 的直接插槽
  })

  it('非 a-card 组件上的任意插槽都不在管辖范围（如 a-drawer > #header）', () => {
    const drawer = SFC('<a-drawer><template #header><span>抽屉头</span></template></a-drawer>')
    expect(scanSfc(drawer).violations).toEqual([])
  })
})

describe('首页看板：图表卡片标题必须挂在 a-card 的 #title 插槽上', () => {
  const CHART_CARDS = {
    'ConversionFunnel.vue': '用户转化漏斗',
    'ActivityTrend.vue': '用户活跃趋势（7天）',
    'OrderRevenueTrend.vue': '订单近7日收益',
    'UserPayTrend.vue': '用户近7天付费趋势',
    'SevenDayTrend.vue': '收支近7天趋势',
    'DeviceOnlineTrend.vue': '近7日在线设备趋势',
  }
  const COMPONENTS_DIR = join(SRC_ROOT, 'views', 'dashboard', 'components')

  for (const [file, title] of Object.entries(CHART_CARDS)) {
    it(`${file} 标题「${title}」写在 #title 上且不残留 #header`, () => {
      const source = readFileSync(join(COMPONENTS_DIR, file), 'utf8')
      const r = scanSfc(source, file)
      expect(r.violations).toEqual([])
      expect(r.slots).toContain('title')
      expect(r.slots).not.toContain('header')
      // 标题文案确实落在 #title 的插槽内容里
      const m = source.match(/<template\s+#title\s*>([\s\S]*?)<\/template>/)
      expect(m).not.toBeNull()
      expect(m[1]).toContain(title)
    })
  }
})

describe('全仓护栏：src 下任何 a-card 都不得使用无效插槽', () => {
  const files = walkVueFiles(SRC_ROOT)
  const results = files.map(f => ({ file: f, ...scanSfc(readFileSync(f, 'utf8'), f) }))

  it('无解析失败的 SFC（否则扫描会有盲区）', () => {
    const broken = results.filter(r => r.parseError).map(r => `${relative(SRC_ROOT, r.file)}: ${r.parseError}`)
    expect(broken).toEqual([])
  })

  it('不存在 a-card + 无效插槽的组合', () => {
    const offenders = results
      .filter(r => r.violations.length)
      .map(r => `${relative(SRC_ROOT, r.file)} → ${r.violations.join(', ')}`)
    expect(offenders).toEqual([])
  })

  it('签名自检：确实扫到了 a-card（防止路径写错导致空扫描恒通过）', () => {
    const cardTotal = results.reduce((sum, r) => sum + r.cardCount, 0)
    expect(cardTotal).toBeGreaterThan(20)
    expect(results.filter(r => r.cardCount > 0).length).toBeGreaterThan(10)
  })
})
