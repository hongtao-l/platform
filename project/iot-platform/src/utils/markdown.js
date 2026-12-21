import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({
    html: false,       // 禁用 HTML 标签（安全）
    linkify: true,     // 自动识别链接
    breaks: true,      // 换行转 <br>
    typographer: true  // 智能引号/破折号
})

// 覆盖默认链接渲染：外链新窗口打开
const defaultRender = md.renderer.rules.link_open || ((tokens, idx, options, env, self) => {
    return self.renderToken(tokens, idx, options)
})

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const hrefIndex = token.attrIndex('href')
    if (hrefIndex >= 0) {
        const href = token.attrs[hrefIndex][1]
        // 外链新标签打开
        if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
            token.attrSet('target', '_blank')
            token.attrSet('rel', 'noopener noreferrer')
        }
    }
    return defaultRender(tokens, idx, options, env, self)
}

/**
 * 渲染 Markdown 文本为 HTML
 * @param {string} text - Markdown 原始文本
 * @returns {string} HTML 字符串
 */
export function renderMarkdown(text) {
    if (!text) return ''
    return md.render(text)
}

export default md
