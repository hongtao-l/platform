import { describe, it, expect } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
// 说明：直接从 dist 引入 Card 组件（不走 'antdv-next' 根 barrel）——根 barrel 会连带加载
// date-picker，在 vitest 的 vite 版本下触发 dayjs 插件解析报错，与本次验证目标无关。
import Card from '../../../../node_modules/antdv-next/dist/card/index.js'

// 直接向 antdv-next 的真实 a-card 传入不同插槽，用 SSR 输出证明：
//   #title → 渲染出标题；#header → 被静默丢弃（这就是线上「卡片没有标题」的原因）
async function renderCard(slots) {
  const app = createSSRApp({ render: () => h(Card, { variant: 'borderless' }, slots) })
  return await renderToString(app)
}

describe('antdv-next a-card 插槽契约（用真实组件验证，避免只靠读源码下结论）', () => {
  it('#title 插槽会渲染出标题', async () => {
    const html = await renderCard({
      title: () => h('span', { class: 'chart-title' }, '用户转化漏斗'),
      default: () => h('div', 'chart'),
    })
    expect(html).toContain('用户转化漏斗')
    expect(html).toContain('ant-card-head')
  })

  it('#header 插槽被静默丢弃（回归护栏：本缺陷的直接证据）', async () => {
    const html = await renderCard({
      header: () => h('span', { class: 'chart-title' }, '用户转化漏斗'),
      default: () => h('div', 'chart'),
    })
    expect(html).not.toContain('用户转化漏斗')
    expect(html).not.toContain('ant-card-head')
  })
})
