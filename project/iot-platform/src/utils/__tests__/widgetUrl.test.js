import { describe, it, expect } from 'vitest'
import { normalizeWidgetBaseUrl } from '../widgetUrl.js'

describe('normalizeWidgetBaseUrl', () => {
  it('清理 http 套 https 的重复协议', () => {
    expect(normalizeWidgetBaseUrl('http://https://serviceagent-node-cn-test.smartcloudcon.com/')).toBe(
      'https://serviceagent-node-cn-test.smartcloudcon.com'
    )
  })

  it('清理 https 套 http 的重复协议', () => {
    expect(normalizeWidgetBaseUrl('https://http://host/')).toBe('http://host')
  })

  it('多层重复协议也能清理', () => {
    expect(normalizeWidgetBaseUrl('http://https://http://host/')).toBe('http://host')
  })

  it('正常地址只去掉末尾斜杠', () => {
    expect(normalizeWidgetBaseUrl(' https://host/ ')).toBe('https://host')
    expect(normalizeWidgetBaseUrl('http://localhost:8000')).toBe('http://localhost:8000')
  })

  it('空值与只有协议返回空字符串', () => {
    expect(normalizeWidgetBaseUrl('')).toBe('')
    expect(normalizeWidgetBaseUrl('   ')).toBe('')
    expect(normalizeWidgetBaseUrl('http://')).toBe('')
  })

  it('无协议地址保持原样', () => {
    expect(normalizeWidgetBaseUrl('serviceagent-node-cn-test.smartcloudcon.com/')).toBe(
      'serviceagent-node-cn-test.smartcloudcon.com'
    )
  })
})
