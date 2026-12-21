import { describe, it, expect, vi } from 'vitest'
import { isTrimTarget, trimElementValue } from '../inputTrim.js'

// 不依赖 jsdom：用最小对象模拟输入元素（isTrimTarget/trimElementValue 只用到这些属性）
function fakeEl(overrides = {}) {
  return {
    nodeType: 1,
    tagName: 'INPUT',
    type: 'text',
    value: '',
    disabled: false,
    readOnly: false,
    dataset: {},
    dispatchEvent: vi.fn(),
    ...overrides,
  }
}

describe('isTrimTarget', () => {
  it('文本输入框与多行文本框需要清理', () => {
    expect(isTrimTarget(fakeEl())).toBe(true)
    expect(isTrimTarget(fakeEl({ tagName: 'TEXTAREA' }))).toBe(true)
    expect(isTrimTarget(fakeEl({ type: 'search' }))).toBe(true)
    expect(isTrimTarget(fakeEl({ type: 'password' }))).toBe(true)
  })

  it('非文本控件不清理', () => {
    ;['checkbox', 'radio', 'file', 'color', 'date', 'range', 'hidden'].forEach((type) => {
      expect(isTrimTarget(fakeEl({ type }))).toBe(false)
    })
  })

  it('禁用/只读不清理', () => {
    expect(isTrimTarget(fakeEl({ disabled: true }))).toBe(false)
    expect(isTrimTarget(fakeEl({ readOnly: true }))).toBe(false)
  })

  it('支持 data-no-trim 豁免（元素自身或祖先）', () => {
    expect(isTrimTarget(fakeEl({ dataset: { noTrim: '' } }))).toBe(false)
    expect(isTrimTarget(fakeEl({ closest: () => ({}) }))).toBe(false)
  })

  it('非元素节点不清理', () => {
    expect(isTrimTarget(null)).toBe(false)
    expect(isTrimTarget({ nodeType: 3 })).toBe(false)
  })
})

describe('trimElementValue', () => {
  it('去掉首尾空格并派发 input 事件同步 v-model', () => {
    const el = fakeEl({ value: '  abc  ' })
    expect(trimElementValue(el)).toBe(true)
    expect(el.value).toBe('abc')
    expect(el.dispatchEvent).toHaveBeenCalledTimes(1)
    expect(el.dispatchEvent.mock.calls[0][0].type).toBe('input')
    expect(el.dispatchEvent.mock.calls[0][0].bubbles).toBe(true)
  })

  it('仅清理首尾，中间空格保留', () => {
    const el = fakeEl({ value: ' a b ' })
    trimElementValue(el)
    expect(el.value).toBe('a b')
  })

  it('全空格清理为空串', () => {
    const el = fakeEl({ value: '   ' })
    trimElementValue(el)
    expect(el.value).toBe('')
  })

  it('无变化时不派发事件', () => {
    const el = fakeEl({ value: 'abc' })
    expect(trimElementValue(el)).toBe(false)
    expect(el.dispatchEvent).not.toHaveBeenCalled()
  })

  it('多行文本框同样清理', () => {
    const el = fakeEl({ tagName: 'TEXTAREA', value: '\n  描述  \n' })
    trimElementValue(el)
    expect(el.value).toBe('描述')
  })

  it('非清理目标直接跳过', () => {
    const el = fakeEl({ type: 'checkbox', value: ' x ' })
    expect(trimElementValue(el)).toBe(false)
    expect(el.value).toBe(' x ')
    expect(el.dispatchEvent).not.toHaveBeenCalled()
  })
})
