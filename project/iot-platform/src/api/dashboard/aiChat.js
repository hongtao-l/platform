import { request } from '@/utils/request'
import { useAppStore } from '@/stores/app.js'

const BASE = '/dashboard/ai'

/** 获取完整 API URL */
function getApiUrl(path) {
  const baseURL = import.meta.env.VITE_APP_BASE_API || ''
  return `${baseURL}${path}`
}

/** 获取 Authorization header */
function getAuthHeader() {
  const appStore = useAppStore()
  if (appStore.requestToken) {
    return { Authorization: appStore.requestToken }
  }
  return {}
}

/**
 * 发送消息（多轮对话，服务端 Redis 管理会话历史）
 * @param {string} message - 用户消息内容（最大 2000 字符）
 * @returns {Promise<{code: number, data: {message: string, usage: number}, message: string}>}
 */
export function sendMessage(message) {
  return request.Post(`${BASE}/chat`, { message }, {
    meta: { server: 'Go' }
  })
}

/**
 * 流式发送消息（SSE），实时返回 AI 回复片段 + SQL 查询过程
 * @param {string} message - 用户消息内容
 * @param {Object} callbacks - 回调函数集合
 * @param {Function} callbacks.onDelta - 收到文本片段：({ content: string }) => void
 * @param {Function} callbacks.onSqlQuery - AI 生成 SQL：({ sql: string, round: number }) => void
 * @param {Function} callbacks.onSqlResult - SQL 执行结果：({ rows: number, round: number }) => void
 * @param {Function} callbacks.onFinish - 流正常结束：({ usage: {total_tokens: number} }) => void
 * @param {Function} callbacks.onError - 发生错误：({ error: string }) => void
 * @returns {AbortController} 用于取消请求
 */
export function sendMessageStream(message, callbacks = {}) {
  const abortController = new AbortController()

  // 异步启动 SSE 流读取
  ;(async () => {
    try {
      const resp = await fetch(getApiUrl(`${BASE}/chat/stream`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeader(),
        },
        body: JSON.stringify({ message }),
        signal: abortController.signal,
      })

      if (!resp.ok) {
        // HTTP 错误：尝试解析 JSON error body
        let errMsg = `HTTP ${resp.status}`
        try {
          const errData = await resp.json()
          errMsg = errData.message || errMsg
        } catch (_) { /* ignore parse error */ }
        callbacks.onError?.({ error: errMsg })
        return
      }

      // 读取 SSE 流
      const reader = resp.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        // 解析 SSE 事件（可能多个事件粘在一起）
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // 最后一段不完整，留到下次

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const jsonStr = line.slice(6).trim()
          if (!jsonStr) continue

          try {
            const event = JSON.parse(jsonStr)
            switch (event.type) {
              case 'delta':
                callbacks.onDelta?.({ content: event.content || '' })
                break
              case 'sql_query':
                callbacks.onSqlQuery?.({ sql: event.sql || '', round: event.round || 0 })
                break
              case 'sql_result':
                callbacks.onSqlResult?.({ rows: event.rows || 0, round: event.round || 0, error: event.error || '' })
                break
              case 'finish':
              case 'done':
                callbacks.onFinish?.({ usage: event.usage })
                break
              case 'error':
                callbacks.onError?.({ error: event.error || '未知错误' })
                break
            }
          } catch (_) {
            // 忽略解析失败的行
          }
        }
      }
    } catch (e) {
      if (e.name === 'AbortError') return // 用户取消，不报错
      callbacks.onError?.({ error: e.message || '网络请求失败' })
    }
  })()

  return abortController
}

/**
 * 重置对话历史
 * @returns {Promise<{code: number, data: {success: boolean}, message: string}>}
 */
export function resetChat() {
  return request.Post(`${BASE}/chat/reset`, {}, {
    meta: { server: 'Go' }
  })
}
