<script setup>
import { ref, nextTick, watch, computed, onUnmounted } from 'vue'
import { App } from 'antdv-next'
import { sendMessageStream, resetChat } from '@/api/dashboard/aiChat'
import { LoadingOutlined, DeleteOutlined, MessageOutlined } from '@antdv-next/icons'
import { renderMarkdown } from '@/utils/markdown.js'

// 示例问题（首次引导）
const EXAMPLE_QUESTIONS = [
  '最近 7 天收入趋势如何？',
  '本月新增了多少用户？',
  '设备在线率有什么变化？',
  '哪个应用的订单量最高？'
]

// 欢迎消息
const WELCOME_MESSAGE = {
  role: 'assistant',
  content: '你好！我是企业运营分析助手 🤖\n\n我可以帮你分析企业近 30 天的运营数据，包括：\n- 📈 **业务增长**：用户增长、设备增长趋势\n- 💰 **收入财务**：App 收入、利润分析\n- 📱 **设备运营**：License 总量、绑定、在线情况\n- 🔄 **转化漏斗**：活跃用户、下单、支付转化\n\n请直接告诉我你想了解的内容吧！',
  usage: 0
}

const visible = defineModel('visible', { type: Boolean, default: false })

const { message, modal } = App.useApp()

const messages = ref([])
const inputText = ref('')
const loading = ref(false)
const currentTables = ref([]) // AI 当前正在查询的表名
const messageListRef = ref(null)
const streamAbortController = ref(null)

// 是否首次打开（无消息历史）
const isFirstOpen = computed(() => messages.value.length === 0)

// 打开抽屉时，如果没有消息则显示欢迎消息
watch(visible, (val) => {
  if (val && messages.value.length === 0) {
    messages.value.push({ ...WELCOME_MESSAGE, time: formatTime() })
  }
})

// 滚动到底部
async function scrollToBottom() {
  await nextTick()
  if (messageListRef.value) {
    messageListRef.value.scrollTop = messageListRef.value.scrollHeight
  }
}

// 格式化时间
function formatTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

// 思考中动画文字
const thinkingDots = ref(0)
let thinkingTimer = null
watch(loading, (val) => {
  if (val) {
    thinkingDots.value = 1
    thinkingTimer = setInterval(() => {
      thinkingDots.value = (thinkingDots.value % 3) + 1
    }, 500)
  } else {
    clearInterval(thinkingTimer)
    thinkingDots.value = 0
    currentTables.value = []
  }
})

// 从 SQL 中提取表名
function extractTables(sql) {
  if (!sql) return []
  const tables = []
  const re = /(?:FROM|JOIN)\s+`?(\w+)`?/gi
  let match
  while ((match = re.exec(sql)) !== null) {
    const name = match[1].toLowerCase()
    if (!tables.includes(name) && name !== 'information_schema') {
      tables.push(name)
    }
  }
  return tables
}

// 发送消息
async function handleSend() {
  const text = inputText.value.trim()
  if (!text || loading.value) return
  messages.value.push({ role: "user", content: text, time: formatTime() })
  inputText.value = ""
  await scrollToBottom()
  loading.value = true
  const streamMsg = { role: "assistant", content: "", usage: 0, time: formatTime() }
  messages.value.push(streamMsg)
  const streamIdx = messages.value.length - 1
  const abortCtrl = sendMessageStream(text, {
    onDelta({ content }) {
      streamMsg.content += content
      messages.value[streamIdx] = { ...streamMsg }
      scrollToBottom()
    },
    onSqlQuery({ sql }) {
      currentTables.value = extractTables(sql)
    },
    onFinish({ usage }) {
      if (usage) streamMsg.usage = usage.total_tokens || 0
      messages.value[streamIdx] = { ...streamMsg }
      if (!streamMsg.content) messages.value.splice(streamIdx, 1)
      loading.value = false
    },
    onError({ error }) {
      if (streamMsg.content) {
        streamMsg.content += `

⚠️ 响应中断：${error}`
        messages.value[streamIdx] = { ...streamMsg }
      } else {
        messages.value.splice(streamIdx, 1)
      }
      loading.value = false
    }
  })
  streamAbortController.value = abortCtrl
  await scrollToBottom()
}
function getErrorMessage(code, msg) {
  const map = {
    40000: '请先登录企业账号再使用 AI 助手',
    40001: '仅支持企业运营相关问题，请咨询业务增长、数据分析等内容',
    40002: 'AI 服务暂不可用，请稍后重试',
    40008: 'AI 服务暂时不可用，请稍后重试'
  }
  return map[code] || msg || '服务异常，请稍后重试'
}

// 重置对话
function handleReset() {
  modal.confirm({
    title: '提示',
    content: '确定要重置对话吗？重置后对话历史将被清除。',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      abortStream()
      loading.value = true
      try {
        const res = await resetChat()
        if (res.code === 0) {
          messages.value = [{ ...WELCOME_MESSAGE, time: formatTime() }]
          message.success('对话已重置')
        } else {
          message.error(res.message || '重置失败')
        }
      } catch {
        message.error('重置失败，请稍后重试')
      } finally {
        loading.value = false
      }
    },
  })
}

function abortStream() {
  if (streamAbortController.value) {
    streamAbortController.value.abort()
    streamAbortController.value = null
  }
}

onUnmounted(() => {
  clearInterval(thinkingTimer)
})

// 关闭抽屉
function handleClose() {
  abortStream()
  visible.value = false
}

function handleExampleClick(question) {
  inputText.value = question
  handleSend()
}

function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    handleSend()
  }
}
</script>

<template>
  <!-- 悬浮触发按钮 -->
  <div class="ai-fab" @click="visible = true" v-show="!visible">
    <MessageOutlined class="ai-fab-icon" />
    <span class="ai-fab-label">AI 助手</span>
  </div>

  <!-- 右侧抽屉 -->
  <a-drawer
    v-model:open="visible"
    placement="right"
    :size="480"
    :mask="{ closable: false }"
    :get-container="false"
    @close="handleClose"
  >
    <!-- 抽屉标题 -->
    <template #title>
      <div class="drawer-header">
        <div class="drawer-header-left">
          <span class="drawer-title">🤖 AI 助手</span>
          <span class="drawer-subtitle">企业运营分析</span>
        </div>
        <a-tooltip title="重置对话" placement="bottom">
          <a-button type="text" @click="handleReset" :disabled="loading">
            <template #icon><DeleteOutlined /></template>
          </a-button>
        </a-tooltip>
      </div>
    </template>

    <!-- 抽屉内容：聊天面板 -->
    <div class="ai-chat-body">
      <!-- 消息列表 -->
      <div class="ai-chat-messages" ref="messageListRef">
        <!-- 首次打开：欢迎消息 + 示例问题 -->
        <template v-if="isFirstOpen">
          <div class="message-item message-ai">
            <div class="message-bubble message-bubble-ai" v-html="renderMarkdown(WELCOME_MESSAGE.content)"></div>
          </div>
          <div class="example-questions">
            <div class="example-title">💡 试试这些问题：</div>
            <div
              v-for="q in EXAMPLE_QUESTIONS"
              :key="q"
              class="example-chip"
              @click="handleExampleClick(q)"
            >
              {{ q }}
            </div>
          </div>
        </template>

        <!-- 历史消息 -->
        <div
          v-for="(msg, index) in messages"
          :key="index"
          class="message-item"
          :class="msg.role === 'user' ? 'message-user' : 'message-ai'"
        >
          <div
            class="message-bubble"
            :class="msg.role === 'user' ? 'message-bubble-user' : 'message-bubble-ai'"
          >
            <div v-html="renderMarkdown(msg.content)"></div>
            <div class="message-meta">
              <span class="message-time">{{ msg.time }}</span>
              <span v-if="msg.usage" class="message-usage">Token: {{ msg.usage }}</span>
            </div>
          </div>
        </div>

        <!-- Loading -->
        <div v-if="loading" class="message-item message-ai">
          <div class="message-bubble message-bubble-ai loading-bubble">
            <LoadingOutlined class="loading-icon" />
            <span>AI 思考中{{ '.'.repeat(thinkingDots) }}</span>
            <span v-if="currentTables.length" class="loading-tables">
              From {{ currentTables.map(t => '`' + t + '`').join(', ') }}
            </span>
          </div>
        </div>
      </div>

      <!-- 输入区 -->
      <div class="ai-chat-input">
        <textarea
          v-model="inputText"
          class="ai-chat-textarea"
          placeholder="输入企业运营相关问题..."
          :disabled="loading"
          @keydown="handleKeydown"
          rows="2"
          maxlength="2000"
        ></textarea>
        <a-button
          type="primary"
          :disabled="!inputText.trim() || loading"
          :loading="loading"
          @click="handleSend"
          class="send-btn"
        >
          <template v-if="!loading">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </template>
        </a-button>
      </div>
    </div>
  </a-drawer>
</template>

<style scoped>
/* 悬浮触发按钮 */
.ai-fab {
  position: fixed;
  bottom: 32px;
  right: 32px;
  z-index: 1000;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #409eff, #337ecc);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(64, 158, 255, 0.4);
  transition: all 0.3s ease;
  user-select: none;
}

.ai-fab:hover {
  transform: scale(1.1);
  box-shadow: 0 6px 24px rgba(64, 158, 255, 0.55);
}

.ai-fab-label { display: none; }

/* 抽屉内部 */
.ai-chat-body {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* 自定义抽屉标题 */
.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.drawer-header-left {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.drawer-subtitle {
  font-size: 12px;
  color: #909399;
}

/* 消息列表 */
.ai-chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f7f8fa;
}

.message-item {
  display: flex;
  max-width: 85%;
}

.message-user { align-self: flex-end; }
.message-ai { align-self: flex-start; }

.message-bubble {
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
}

.message-bubble-user {
  background: #409eff;
  color: #fff;
  border-bottom-right-radius: 4px;
}

.message-bubble-ai {
  background: #fff;
  color: #303133;
  border-bottom-left-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

/* ===== Markdown 渲染样式 ===== */
.message-bubble-ai :deep(p) { margin: 0 0 6px; }
.message-bubble-ai :deep(p:last-child) { margin-bottom: 0; }

/* 标题 */
.message-bubble-ai :deep(h1),
.message-bubble-ai :deep(h2),
.message-bubble-ai :deep(h3),
.message-bubble-ai :deep(h4),
.message-bubble-ai :deep(h5),
.message-bubble-ai :deep(h6) {
  margin: 10px 0 6px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}
.message-bubble-ai :deep(h1) { font-size: 18px; }
.message-bubble-ai :deep(h2) { font-size: 16px; }
.message-bubble-ai :deep(h3) { font-size: 15px; }
.message-bubble-ai :deep(h4) { font-size: 14px; }

/* 粗体 / 斜体 */
.message-bubble-ai :deep(strong) { color: #303133; font-weight: 600; }
.message-bubble-ai :deep(em) { font-style: italic; }

/* 行内代码 */
.message-bubble-ai :deep(code) {
  background: #f0f2f5;
  padding: 1px 5px;
  border-radius: 3px;
  font-size: 13px;
  color: #e67e22;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

/* 代码块 */
.message-bubble-ai :deep(pre) {
  background: #282c34;
  color: #abb2bf;
  padding: 10px 12px;
  border-radius: 6px;
  overflow-x: auto;
  margin: 8px 0;
  line-height: 1.5;
}
.message-bubble-ai :deep(pre code) {
  background: transparent;
  color: inherit;
  padding: 0;
  font-size: 12px;
  border-radius: 0;
}

/* 无序列表 */
.message-bubble-ai :deep(ul) {
  margin: 4px 0;
  padding-left: 18px;
  list-style: disc;
}
.message-bubble-ai :deep(ul li) { margin-bottom: 2px; line-height: 1.6; }

/* 有序列表 */
.message-bubble-ai :deep(ol) {
  margin: 4px 0;
  padding-left: 18px;
  list-style: decimal;
}
.message-bubble-ai :deep(ol li) { margin-bottom: 2px; line-height: 1.6; }

/* 引用块 */
.message-bubble-ai :deep(blockquote) {
  margin: 8px 0;
  padding: 6px 12px;
  border-left: 3px solid #409eff;
  background: #f0f7ff;
  color: #606266;
  border-radius: 0 4px 4px 0;
}
.message-bubble-ai :deep(blockquote p) { margin: 0; }

/* 表格 */
.message-bubble-ai :deep(table) {
  width: 100%;
  margin: 8px 0;
  border-collapse: collapse;
  font-size: 13px;
}
.message-bubble-ai :deep(th),
.message-bubble-ai :deep(td) {
  border: 1px solid #dcdfe6;
  padding: 6px 10px;
  text-align: left;
}
.message-bubble-ai :deep(th) {
  background: #f5f7fa;
  font-weight: 600;
  color: #606266;
}
.message-bubble-ai :deep(td) { color: #303133; }
.message-bubble-ai :deep(tr:nth-child(even) td) { background: #fafafa; }

/* 表格容器：横向滚动（小屏幕） */
.message-bubble-ai :deep(.table-wrapper) {
  overflow-x: auto;
  margin: 8px 0;
}

/* 链接 */
.message-bubble-ai :deep(a) {
  color: #409eff;
  text-decoration: none;
}
.message-bubble-ai :deep(a:hover) { text-decoration: underline; }

/* 分割线 */
.message-bubble-ai :deep(hr) {
  margin: 10px 0;
  border: none;
  border-top: 1px solid #ebeef5;
}

/* 图片 */
.message-bubble-ai :deep(img) {
  max-width: 100%;
  border-radius: 4px;
}

.message-user .message-meta { color: rgba(255, 255, 255, 0.7); margin-top: 4px; }
.message-ai .message-meta { color: #909399; margin-top: 4px; }

.message-meta {
  display: flex;
  gap: 8px;
  font-size: 11px;
}

.loading-bubble {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #909399;
  flex-wrap: wrap;
}

.loading-tables {
  font-size: 11px;
  color: #409eff;
  background: #ecf5ff;
  padding: 2px 8px;
  border-radius: 10px;
}

/* 示例问题 */
.example-questions {
  align-self: flex-start;
  max-width: 85%;
}

.example-title {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.example-chip {
  display: inline-block;
  padding: 6px 12px;
  margin: 0 8px 8px 0;
  background: #fff;
  border: 1px solid #dcdfe6;
  border-radius: 16px;
  font-size: 12px;
  color: #409eff;
  cursor: pointer;
  transition: all 0.2s;
}

.example-chip:hover {
  border-color: #409eff;
  background: #ecf5ff;
}

/* 输入区 */
.ai-chat-input {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid #ebeef5;
  background: #fff;
  flex-shrink: 0;
}

.ai-chat-textarea {
  flex: 1;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 14px;
  line-height: 1.5;
  resize: none;
  outline: none;
  font-family: inherit;
  transition: border-color 0.2s;
}

.ai-chat-textarea:focus { border-color: #409eff; }
.ai-chat-textarea:disabled {
  background: #f5f7fa;
  cursor: not-allowed;
}

.send-btn { flex-shrink: 0; }

.ai-chat-messages::-webkit-scrollbar-thumb:hover { background: #c0c4cc; }

/* 覆盖 a-drawer 内部样式（get-container=false） */
:deep(.ant-drawer-header) {
  margin-bottom: 0;
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
}

:deep(.ant-drawer-body) {
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.ai-fab-icon {
  font-size: 24px;
}

.loading-icon {
  font-size: 16px;
  animation: ai-spin 1s linear infinite;
}

@keyframes ai-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
</style>

