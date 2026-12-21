// 评论附件展示辅助函数

// 从 URL 末段解析文件名并解码；解析失败时回退原字符串
export function attachmentFileName(url) {
  const raw = String(url).split('/').filter(Boolean).pop() || String(url)
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

// 是否图片附件（按 URL 扩展名判断，忽略 query/hash）
export function isImageAttachment(url) {
  return /\.(jpe?g|png|gif|bmp|webp|svg|ico)(\?|#|$)/i.test(String(url))
}
