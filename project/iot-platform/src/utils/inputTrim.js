/**
 * 全局输入框前后空格清理（默认行为）
 *
 * 目标：页面不需要任何额外写法，输入框失焦或回车时自动去掉首尾空格，并同步回 v-model。
 * 实现：document 捕获阶段事件委托，覆盖 a-input / a-textarea / a-input-password /
 *       a-input-search 以及 JS 渲染的输入框（逐页加指令或包装组件均做不到全覆盖）。
 *
 * 规范见 herness/00-SOP.md §二 第 10 条；确需保留首尾空格的输入框，在元素或祖先上加
 * data-no-trim 豁免，并在代码注释中说明原因。
 */

// 非文本控件：value 不是用户可编辑文本，不参与 trim
const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'date',
  'datetime-local',
  'file',
  'hidden',
  'image',
  'month',
  'radio',
  'range',
  'reset',
  'submit',
  'time',
  'week',
])

/**
 * 是否是需要清理空格的输入元素
 * @param {Element} el
 * @returns {boolean}
 */
export function isTrimTarget(el) {
  if (!el || (el.nodeType && el.nodeType !== 1)) return false
  if (el.disabled || el.readOnly) return false
  if (el.dataset && 'noTrim' in el.dataset) return false
  if (typeof el.closest === 'function' && el.closest('[data-no-trim]')) return false
  if (el.tagName === 'TEXTAREA') return true
  if (el.tagName !== 'INPUT') return false
  return !NON_TEXT_INPUT_TYPES.has(String(el.type || 'text').toLowerCase())
}

/**
 * 清理元素值的首尾空格；有变化时同步回组件模型
 * 只改 DOM 值不会更新 v-model，必须派发 input 事件让 antdv 的 update:value 回写。
 * @param {Element} el
 * @returns {boolean} 是否发生了清理
 */
export function trimElementValue(el) {
  if (!isTrimTarget(el)) return false
  const value = el.value
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (trimmed === value) return false
  el.value = trimmed
  el.dispatchEvent(new Event('input', { bubbles: true }))
  return true
}

let installed = false

/**
 * 注册全局监听（应用启动时调用一次）
 */
export function installInputTrim() {
  if (installed || typeof document === 'undefined') return
  installed = true

  // 失焦：捕获阶段先于组件自身的 blur/change 执行，保证表单校验读到的是 trim 后的值
  document.addEventListener('focusout', (e) => trimElementValue(e.target), true)

  // 回车：单行输入框回车即提交/搜索且不会失焦，需单独处理；textarea 回车是换行，不处理
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' || e.isComposing) return
      if (e.target && e.target.tagName === 'INPUT') trimElementValue(e.target)
    },
    true,
  )
}
