import { describe, it, expect } from 'vitest'
import {
  MAX_CAPTIONS,
  MAX_CONTENT_LENGTH,
  ELLIPSIS,
  CAPTION_HREF,
  markdownToPlainText,
  buildCaptionText,
  buildUnreadCaptions,
  shouldShowCaption,
} from '../helper.js'

describe('markdownToPlainText', () => {
  it('去除标题/加粗/行内代码等语法，保留文字', () => {
    expect(markdownToPlainText('# v1.2.0\n\n**新增** `订阅` 功能')).toBe('v1.2.0 新增 订阅 功能')
  })

  it('链接保留文字、图片丢弃', () => {
    expect(markdownToPlainText('详见 [文档](https://a.b) ![图](x.png)')).toBe('详见 文档')
  })

  it('列表/引用标记与换行折叠为单行', () => {
    expect(markdownToPlainText('- 第一项\n- 第二项\n\n> 备注')).toBe('第一项 第二项 备注')
  })

  it('代码块整体丢弃', () => {
    expect(markdownToPlainText('说明\n\n```js\nconst a = 1\n```')).toBe('说明')
  })

  it('空/非字符串入参返回空串', () => {
    expect(markdownToPlainText('')).toBe('')
    expect(markdownToPlainText(undefined)).toBe('')
    expect(markdownToPlainText(null)).toBe('')
  })
})

describe('buildCaptionText', () => {
  it('格式为「标题：内容」', () => {
    expect(buildCaptionText('v1.2.0 发布', '新增订阅功能')).toBe('v1.2.0 发布：新增订阅功能')
  })

  it('内容为纯 Markdown 时先去语法再拼接', () => {
    expect(buildCaptionText('发版', '# 更新\n\n- **A**\n- B')).toBe('发版：更新 A B')
  })

  it('无内容时仅展示标题（不带冒号）', () => {
    expect(buildCaptionText('标题', '')).toBe('标题')
    expect(buildCaptionText('标题', undefined)).toBe('标题')
  })

  it('内容过长时截断为 40 字并以「...」结尾', () => {
    const long = '甲'.repeat(100)
    const text = buildCaptionText('标题', long)
    expect(text).toBe(`标题：${'甲'.repeat(MAX_CONTENT_LENGTH)}${ELLIPSIS}`)
    expect(text.endsWith(ELLIPSIS)).toBe(true)
    expect(text.length).toBe('标题：'.length + MAX_CONTENT_LENGTH + ELLIPSIS.length)
  })

  it('内容长度恰为上限时不截断', () => {
    const exact = '乙'.repeat(MAX_CONTENT_LENGTH)
    expect(buildCaptionText('标题', exact)).toBe(`标题：${exact}`)
  })

  it('支持自定义内容上限', () => {
    expect(buildCaptionText('标题', '甲乙丙丁', 2)).toBe('标题：甲乙...')
  })
})

describe('buildUnreadCaptions', () => {
  const list = [
    { id: 1, title: 'v1.2.0 发布', content: '新增订阅功能', isRead: false },
    { id: 2, title: 'v1.1.0 发布', content: '修复若干问题', isRead: true },
    { id: 3, title: 'v1.3.0 发布', content: '', isRead: false },
  ]

  it('仅保留未读项，正文拼为「标题：内容」（无内容仅标题）', () => {
    expect(buildUnreadCaptions(list)).toEqual([
      { key: 1, text: 'v1.2.0 发布：新增订阅功能', tone: 'info', href: CAPTION_HREF },
      { key: 3, text: 'v1.3.0 发布', tone: 'info', href: CAPTION_HREF },
    ])
  })

  it('全部已读时返回空数组', () => {
    expect(buildUnreadCaptions(list.map(i => ({ ...i, isRead: true })))).toEqual([])
  })

  it('默认条数上限为 10', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, title: `t${i + 1}`, content: 'c', isRead: false }))
    expect(MAX_CAPTIONS).toBe(10)
    expect(buildUnreadCaptions(many)).toHaveLength(10)
    expect(buildUnreadCaptions(many)[0].key).toBe(1)
  })

  it('支持自定义条数上限', () => {
    const many = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, title: `t${i + 1}`, content: 'c', isRead: false }))
    expect(buildUnreadCaptions(many, 3)).toHaveLength(3)
  })

  it('过滤 null / undefined / 无标题项，且不抛异常', () => {
    const messy = [null, undefined, { id: 1, content: 'x', isRead: false }, { id: 2, title: '', isRead: false }, { id: 3, title: 'ok', content: 'c', isRead: false }]
    expect(buildUnreadCaptions(messy)).toEqual([
      { key: 3, text: 'ok：c', tone: 'info', href: CAPTION_HREF },
    ])
  })

  it('非数组入参降级为空数组', () => {
    expect(buildUnreadCaptions(null)).toEqual([])
    expect(buildUnreadCaptions(undefined)).toEqual([])
    expect(buildUnreadCaptions({})).toEqual([])
  })
})

describe('shouldShowCaption', () => {
  it('更新日志页内不展示', () => {
    expect(shouldShowCaption('/announcement')).toBe(false)
  })

  it('登录页不展示', () => {
    expect(shouldShowCaption('/login')).toBe(false)
  })

  it('其他已登录页面展示', () => {
    expect(shouldShowCaption('/index')).toBe(true)
    expect(shouldShowCaption('/dashboard')).toBe(true)
  })
})
