// Widget 基础地址归一化：兼容历史脏值（http://https://host）与末尾斜杠。
export function normalizeWidgetBaseUrl(raw) {
  let base = String(raw || '').trim()
  for (;;) {
    const lower = base.toLowerCase()
    const idx = lower.indexOf('://')
    if (idx < 0) break
    const rest = lower.slice(idx + 3)
    if (!rest.startsWith('http://') && !rest.startsWith('https://')) break
    base = base.slice(idx + 3)
  }
  base = base.replace(/\/+$/, '')
  if (/^https?:$/i.test(base)) return ''
  return base
}
