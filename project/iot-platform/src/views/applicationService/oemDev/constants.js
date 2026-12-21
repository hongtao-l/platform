/*
	AI 开发任务 —— 状态/失败分类/阶段文案与可执行动作矩阵（唯一来源）
	与后端 oem_dev 状态机、12 类失败分类、5 道工序保持一致；页面里不要再散落状态判断
*/

export const TASK_STATUS = {
    queued: { text: '排队中', color: 'default', dot: false },
    preparing: { text: '准备中', color: 'processing', dot: true },
    developing: { text: '开发中', color: 'processing', dot: true },
    verifying: { text: '核验中', color: 'processing', dot: true },
    building: { text: '打包中', color: 'processing', dot: true },
    succeeded: { text: '已完成', color: 'success', dot: false },
    failed: { text: '已失败', color: 'error', dot: false },
    canceled: { text: '已取消', color: 'default', dot: false },
    timeout: { text: '已超时', color: 'warning', dot: false }
}

// 进行中状态（列表轮询 / 详情轮询的判定依据）
export const RUNNING_STATUS = ['queued', 'preparing', 'developing', 'verifying', 'building']

export const MODULE_STATUS = {
    pending: { text: '待开始', color: 'default' },
    running: { text: '进行中', color: 'processing' },
    done: { text: '已完成', color: 'success' },
    failed: { text: '失败', color: 'error' },
    skipped: { text: '已跳过', color: 'default' }
}

export const BUILD_STATUS = {
    pending: { text: '待触发', color: 'default' },
    running: { text: '构建中', color: 'processing' },
    success: { text: '成功', color: 'success' },
    failed: { text: '失败', color: 'error' },
    canceled: { text: '已取消', color: 'default' },
    timeout: { text: '已超时', color: 'warning' }
}

export const STAGE_STATUS = {
    pending: { text: '等待中', color: 'default' },
    running: { text: '进行中', color: 'processing' },
    done: { text: '已完成', color: 'success' },
    failed: { text: '失败', color: 'error' },
    skipped: { text: '已跳过', color: 'default' }
}

// 5 道工序的展示名（后端 stageCode）
export const STAGE_LABEL = {
    prepare: '准备',
    reskin: '换肤',
    verify: '核验',
    commit: '提交',
    build: '打包'
}

export const FAIL_CODE = {
    ENV_PREPARE: '环境准备失败',
    DESIGN_PARSE: '清单解析失败',
    BASE_CHECK: '基座校验失败',
    COMPILE_ERROR: '编译失败',
    TEST_FAILED: '测试失败',
    BOUNDARY_VIOLATION: '越界改动',
    PUSH_FAILED: '代码推送失败',
    BUILD_TRIGGER: '打包触发失败',
    BUILD_FAILED: '打包失败',
    TIMEOUT: '超时',
    AGENT_LOST: '执行器失联',
    CANCELLED: '已取消'
}

export const STAGE_OPTIONS = [
    { value: 1, label: '一阶段' },
    { value: 2, label: '二阶段' }
]

export const STATUS_OPTIONS = Object.keys(TASK_STATUS).map((k) => ({ value: k, label: TASK_STATUS[k].text }))

// 按钮可见性矩阵：页面只调用这三个函数
export const isRunning = (s) => RUNNING_STATUS.includes(s)

export const canCancel = (s) => isRunning(s)
export const canRetry = (s) => ['failed', 'timeout', 'canceled'].includes(s)
export const canHandover = (s) => ['failed', 'timeout'].includes(s)

export const stageText = (stage) => (stage === 1 ? '一阶段' : stage === 2 ? '二阶段' : '-')
export const failText = (code) => FAIL_CODE[code] || (code ? code : '-')

// 后端 Unix 秒 → YYYY-MM-DD HH:mm
export function fmtTime(sec) {
    if (!sec) return '-'
    const d = new Date(sec * 1000)
    const p = (n) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

// 秒 → mm:ss / hh:mm
export function fmtDuration(sec) {
    if (!sec || sec < 0) return '-'
    const h = Math.floor(sec / 3600)
    const m = Math.floor((sec % 3600) / 60)
    const s = Math.floor(sec % 60)
    const p = (n) => String(n).padStart(2, '0')
    return h > 0 ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`
}

// 字节 → 人类可读
export function fmtSize(bytes) {
    if (!bytes || bytes <= 0) return '-'
    const units = ['B', 'KB', 'MB', 'GB']
    let v = bytes
    let i = 0
    while (v >= 1024 && i < units.length - 1) {
        v /= 1024
        i++
    }
    return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

// 后端错误码 → 用户可读文案（与页面设计 §7.2 一致）
export const ERROR_TEXT = {
    41000: '项目不存在或已删除',
    41001: '需完成前置资料并确认 UI 设计后才能开发',
    41002: '该阶段已有进行中任务，请等待其结束或取消',
    41003: '参数不合法',
    41004: '模块名不合法',
    41005: '所选平台/区域超出项目定制范围',
    41006: '当前排队已满，请稍后重试',
    41007: '操作过于频繁，请 10 秒后重试',
    41008: '任务不存在',
    41009: '任务当前状态不支持该操作，请刷新后重试',
    41010: '回调验签失败',
    41011: '执行器繁忙，已重新排队',
    41012: '执行器错误',
    41013: '打包服务异常',
    41014: '任务已超时',
    41015: 'AI 开发服务暂时不可用，请稍后重试',
    41016: '回写失败，系统将自动重试',
    41099: '服务内部错误'
}

export function errText(code, fallback) {
    return ERROR_TEXT[code] || fallback || '操作失败，请稍后重试'
}

// ===== 列表页纯逻辑（抽出来便于单测：轮询/徽标/成功率/查询参数）=====

// 列表内存在进行中任务时每 5s 刷新
export const POLL_INTERVAL_MS = 5000
// 连续 N 次拉取失败后提示「数据可能不是最新」
export const STALE_FAIL_THRESHOLD = 3

export const hasRunning = (list) => (list || []).some((i) => RUNNING_STATUS.includes(i.status))
export const countRunning = (list) => (list || []).filter((i) => RUNNING_STATUS.includes(i.status)).length
export const isStale = (failCount) => failCount >= STALE_FAIL_THRESHOLD

// 状态 → a-badge 的 status（合法值：success/processing/default/error/warning）
export function badgeStatus(s) {
    switch (s) {
        case 'succeeded': return 'success'
        case 'failed': return 'error'
        case 'timeout': return 'warning'
        case 'queued': return 'default'
        case 'canceled': return 'default'
        default: return 'processing'
    }
}

// 成功率：无任务时 0（不显示 NaN），四舍五入到整数百分比
export function successRate(total, success) {
    if (!total || total <= 0) return 0
    const ok = success || 0
    return Math.round((ok / total) * 100)
}

// 列表查询参数：后端最小契约只有 keyword（任务号/项目名模糊；编排侧不存企业名），
// 任务号精确筛选也走它；空值不传，stage 缺省 0（全部）
export function buildListQuery({ page = 1, pageSize = 20, taskNo = '', keyword = '', stage = 0, status = '' } = {}) {
    return {
        page,
        pageSize,
        keyword: taskNo || keyword || undefined,
        stage: stage || 0,
        status: status || ''
    }
}