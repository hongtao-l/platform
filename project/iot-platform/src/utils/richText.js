/**
 * 富文本工具集（供 RichEditor 组件与 TAPD 创建抽屉使用）
 * 图片扩展名白名单：命中走 <img>，否则转 <a> 链接
 */
export const IMAGE_EXT_REG = /\.(jpe?g|png|gif|bmp|webp|svg|ico)(\?|$)/i

/** URL → 文件名（末段解码） */
export function fileNameFromUrl(url) {
  if (!url) return ''
  const raw = String(url).split('/').filter(Boolean).pop() || String(url)
  try { return decodeURIComponent(raw) } catch { return raw }
}

/** 是否图片附件 */
export function isImageUrl(url) {
  return IMAGE_EXT_REG.test(String(url))
}

/**
 * 用"工单描述 + 工单附件"生成富文本初始 HTML（PRD R3/R4）
 * - 描述：按换行拆段，特殊字符转义后包 <p>
 * - 图片附件：<p><img src style="max-width:100%"></p>
 * - 非图片附件：<p><a href>📎 文件名</a></p>
 * @param {string} description 工单问题描述
 * @param {string[]} attachments 附件 URL 数组
 * @returns {string} HTML
 */
export function buildInitHtml(description = '', attachments = []) {
  const parts = []
  const desc = String(description || '')
  if (desc.trim()) {
    // 逐段转义
    const paragraphs = desc
      .split(/\r?\n/)
      .map(line => escapeHtml(line.trim()))
      .filter(line => line !== '')
    if (paragraphs.length > 0) {
      parts.push(`<p>${paragraphs.join('</p><p>')}</p>`)
    }
  }
  ;(attachments || []).forEach(url => {
    const u = String(url || '').trim()
    if (!u) return
    if (isImageUrl(u)) {
      parts.push(`<p><img src="${escapeAttr(u)}" style="max-width:100%"/></p>`)
    } else {
      const name = fileNameFromUrl(u) || u
      parts.push(`<p><a href="${escapeAttr(u)}">📎 ${escapeHtml(name)}</a></p>`)
    }
  })
  return parts.join('')
}

/**
 * 富文本内容是否为空（忽略 <p><br> 等空标签与空白）
 * @param {string} html
 */
export function richTextEmpty(html) {
  if (!html) return true
  const text = String(html)
    // 去注释
    .replace(/<!--[\s\S]*?-->/g, '')
    // 图片视为内容（存在图片附件则不空）
    .replace(/<img[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ')
    .trim()
  return text === '' && !/<img[\s>]/i.test(html)
}

/** HTML 特殊字符转义 */
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 属性值转义 */
function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

/**
 * 文件大小格式化（字节 → B/KB/MB/GB）
 * @param {number} size
 */
export function formatFileSize(size) {
  if (!size || size <= 0) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(2)} GB`
}

/**
 * 附件类型（按扩展名分色）→ 返回 { type, label }
 * type: image / zip / pdf / excel / word / ppt / txt / audio / video / other
 */
export function getFileType(url = '') {
  const ext = (fileNameFromUrl(url).split('.').pop() || '').toLowerCase()
  if (isImageUrl(url)) return { type: 'image', label: '图片' }
  const map = {
    zip: 'zip', rar: 'zip', '7z': 'zip', tar: 'zip', gz: 'zip',
    pdf: 'pdf',
    xls: 'excel', xlsx: 'excel', csv: 'excel',
    doc: 'word', docx: 'word',
    ppt: 'ppt', pptx: 'ppt',
    txt: 'txt', log: 'txt', md: 'txt',
    mp3: 'audio', wav: 'audio', ogg: 'audio',
    mp4: 'video', mov: 'video', avi: 'video', mkv: 'video',
  }
  return { type: map[ext] || 'other', label: (map[ext] || 'other') }
}

/** 简易 HTML 清洗：仅保留 p/br/img/a/strong 等白名单节点属性（渲染 TAPD 回显富文本用，防 XSS） */
export function sanitizeRichHtml(html) {
  if (!html) return ''
  // 去除 script/style/iframe/object/embed/on* 事件
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?\/?>/gi, '')
    // 移除所有 on* 事件属性与 javascript: 协议
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/<([a-z][a-z0-9]*)[^>]*?(\/?)>/gi, (m, tag, selfClose) => {
      const allowTags = ['p', 'br', 'img', 'a', 'strong', 'b', 'em', 'i', 'u', 's', 'span', 'div', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'table', 'thead', 'tbody', 'tr', 'td', 'th']
      if (!allowTags.includes(tag.toLowerCase())) return ''
      return m
    })
}
