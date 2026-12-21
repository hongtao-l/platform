import { request } from '@/utils/request.js'

/*
	AI 自动化 OEM 开发 —— 业务接口封装（7 个）
	后端：ecosystem-platform internal/logic/oemdev（薄转发到 oem-dev-orchestrator）
	约定：res.code === 0/200 为成功，业务数据在 res.data
*/

// 触发 AI 开发任务（业务层做门禁 + 项目快照）
export function triggerDevTask(data) {
    return request.Post('/oem/dev/task/trigger', data, { meta: {} })
}

// 任务列表（分页）
export function listDevTask(data) {
    return request.Post('/oem/dev/task/list', data, { meta: {} })
}

// 任务详情：任务 + 工序 + 模块 + 构建记录
export function getDevTaskDetail(params) {
    return request.Get('/oem/dev/task/detail', { params, meta: {} })
}

// 重试：mode 1=全量重跑 2=仅失败模块（总是新建分支）
export function retryDevTask(data) {
    return request.Post('/oem/dev/task/retry', data, { meta: {} })
}

// 取消进行中的任务
export function cancelDevTask(data) {
    return request.Post('/oem/dev/task/cancel', data, { meta: {} })
}

// 转人工：恢复项目阶段的人工构建入口
export function handoverDevTask(data) {
    return request.Post('/oem/dev/task/handover', data, { meta: {} })
}

// 统计：近 N 天任务数与成功率
export function getDevTaskStatistics(params) {
    return request.Get('/oem/dev/task/statistics', { params, meta: {} })
}
