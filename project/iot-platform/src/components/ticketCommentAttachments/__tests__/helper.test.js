import { describe, expect, it } from 'vitest'
import { attachmentFileName, isImageAttachment } from '../helper.js'

describe('ticketCommentAttachments helper', () => {
  it('解析 URL 末段文件名并解码', () => {
    expect(attachmentFileName('https://cos.example.com/a/%E6%97%A5%E5%BF%97.pdf')).toBe('日志.pdf')
    expect(attachmentFileName('https://cos.example.com/a/b.zip')).toBe('b.zip')
  })

  it('URL 无法解析末段时回退原字符串', () => {
    expect(attachmentFileName('')).toBe('')
    expect(attachmentFileName('plain-name.txt')).toBe('plain-name.txt')
  })

  it('识别常见图片扩展名', () => {
    expect(isImageAttachment('https://cos.example.com/a.png')).toBe(true)
    expect(isImageAttachment('https://cos.example.com/a.JPG')).toBe(true)
    expect(isImageAttachment('https://cos.example.com/a.webp?x=1')).toBe(true)
    expect(isImageAttachment('https://cos.example.com/a.pdf')).toBe(false)
    expect(isImageAttachment('https://cos.example.com/a.zip')).toBe(false)
  })
})
