/**
 * 把 docs/agreements/hivicam 下的协议 Markdown 转成官网可用的 HTML 页面。
 * 用法：node tools/md2html.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import url from 'node:url'

const __dirname = path.dirname(url.fileURLToPath(import.meta.url))
const SITE = path.resolve(__dirname, '..')
const SRC = path.resolve(SITE, '../../docs/agreements/hivicam')

const JOBS = [
  { src: '国内/隐私协议_中文.md', out: 'legal/privacy.html', title: '隐私政策', lang: 'zh', home: '../index.html', homeText: '返回首页' },
  { src: '国内/用户协议_中文.md', out: 'legal/terms.html', title: '用户协议', lang: 'zh', home: '../index.html', homeText: '返回首页' },
  { src: '海外/隐私协议_英文.md', out: 'legal/privacy-en.html', title: 'Privacy Policy', lang: 'en', home: '../index.html', homeText: 'Back to home' },
  { src: '海外/用户协议_英文.md', out: 'legal/terms-en.html', title: 'Terms of Service', lang: 'en', home: '../index.html', homeText: 'Back to home' }
]

/* ---------- 行内标记 ---------- */
function inline(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\\\|/g, '|')
}

/* ---------- 表格 ---------- */
function renderTable(lines) {
  const rows = lines.map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
  const head = rows[0]
  const body = rows.slice(2) // 跳过 |---| 分隔行
  const th = head.map(h => `<th>${inline(h)}</th>`).join('')
  const trs = body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('\n        ')
  return `<div class="table-wrap"><table>
        <thead><tr>${th}</tr></thead>
        <tbody>
        ${trs}
        </tbody>
      </table></div>`
}

/* ---------- 主转换 ---------- */
function convert(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n')
  const out = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // 空行
    if (!line.trim()) { i++; continue }

    // 水平线
    if (/^---+$/.test(line.trim())) { out.push('<hr />'); i++; continue }

    // 标题
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      const level = h[1].length
      out.push(`<h${level}>${inline(h[2])}</h${level}>`)
      i++
      continue
    }

    // 引用块
    if (/^>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ''))
        i++
      }
      out.push(`<blockquote>${buf.map(b => inline(b)).join('<br />')}</blockquote>`)
      continue
    }

    // 表格
    if (line.trim().startsWith('|') && lines[i + 1] && /^\s*\|[-:\s|]+\|\s*$/.test(lines[i + 1])) {
      const buf = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        buf.push(lines[i])
        i++
      }
      out.push(renderTable(buf))
      continue
    }

    // 无序列表
    if (/^\s*-\s+/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*-\s+/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*-\s+/, ''))
        i++
      }
      out.push(`<ul>${buf.map(b => `<li>${inline(b)}</li>`).join('')}</ul>`)
      continue
    }

    // 有序列表
    if (/^\s*\d+\.\s+/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*\d+\.\s+/, ''))
        i++
      }
      out.push(`<ol>${buf.map(b => `<li>${inline(b)}</li>`).join('')}</ol>`)
      continue
    }

    // 段落（连续非空行合并）
    const buf = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>\s?|\s*-\s+|\s*\d+\.\s+|\|)/.test(lines[i]) && !/^---+$/.test(lines[i].trim())) {
      buf.push(lines[i].trim())
      i++
    }
    if (buf.length) out.push(`<p>${inline(buf.join(' '))}</p>`)
    else i++
  }

  return out.join('\n      ')
}

/* ---------- 页面模板 ---------- */
function page({ title, lang, body, home, homeText }) {
  const isEn = lang === 'en'
  return `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'zh-CN'}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} · Hivicam</title>
<link rel="stylesheet" href="../assets/style.css" />
<link rel="stylesheet" href="../assets/legal.css" />
</head>
<body class="legal-page">

<header class="legal-bar">
  <a class="legal-home" href="${home}">
    <span class="brand-mark" aria-hidden="true"><img src="../assets/logo.svg" alt="" /></span>
    <span>${homeText}</span>
  </a>
  <span class="legal-app">${isEn ? 'Hivicam' : '汇视爱'}</span>
</header>

<main class="legal-wrap">
  <article class="legal-body">
      ${body}
  </article>
</main>

<footer class="footer">
  <div class="container footer-inner">
    <div class="footer-brand">
      <span class="brand-mark" aria-hidden="true"><img src="../assets/logo.svg" alt="" /></span>
      <div>
        <div class="footer-name">${isEn ? 'Hivicam' : '汇视爱'}</div>
        <div class="footer-org">${isEn ? 'Shenzhen Hui Yun Communication Technology Co., Ltd.' : '深圳市汇云通讯科技有限公司'}</div>
      </div>
    </div>
    <div class="footer-meta">
      ${isEn ? '' : '<span class="footer-icp">粤ICP备18044354号</span>'}
      <span class="footer-copy">© 2026 Shenzhen Hui Yun Communication Technology Co., Ltd.</span>
    </div>
  </div>
</footer>

</body>
</html>
`
}

/* ---------- 执行 ---------- */
for (const job of JOBS) {
  const srcPath = path.join(SRC, job.src)
  if (!fs.existsSync(srcPath)) {
    console.warn('跳过（源文件不存在）:', job.src)
    continue
  }
  const md = fs.readFileSync(srcPath, 'utf8')
  const html = page({ ...job, body: convert(md) })
  const outPath = path.join(SITE, job.out)
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, html, 'utf8')
  console.log('✓', job.out)
}
