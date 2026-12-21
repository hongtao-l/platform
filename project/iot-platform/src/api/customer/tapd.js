import { request } from '@/utils/request.js'

// ==================== 工单接入 TAPD ====================

// 查询工单的 TAPD 映射信息（未创建返回 hasCreated=false）
export function getTicketTapd(ticketNo) {
    return request.Get(`/ticket/tapd/info/${ticketNo}`, { meta: {} })
}

// 空间列表（可选 companyId / category）
export function getTapdWorkspaceList(params) {
    return request.Get('/ticket/tapd/workspace/list', { params, meta: {} })
}

// 需求分类
export function getTapdCategoryList(params) {
    return request.Get('/ticket/tapd/category/list', { params, meta: {} })
}

// 成员列表（处理人/创建人）
export function getTapdMemberList(params) {
    return request.Get('/ticket/tapd/member/list', { params, meta: {} })
}

// 需求优先级
export function getTapdStoryPriority(params) {
    return request.Get('/ticket/tapd/story/priority', { params, meta: {} })
}

// 缺陷来源
export function getTapdBugSource(params) {
    return request.Get('/ticket/tapd/bug/source', { params, meta: {} })
}

// 缺陷优先级
export function getTapdBugPriority(params) {
    return request.Get('/ticket/tapd/bug/priority', { params, meta: {} })
}

// 缺陷严重程度
export function getTapdBugSeverity(params) {
    return request.Get('/ticket/tapd/bug/severity', { params, meta: {} })
}

// 创建 TAPD 需求
export function createTapdStory(data) {
    return request.Post('/ticket/tapd/story/create', data, { meta: {} })
}

// 创建 TAPD 缺陷
export function createTapdBug(data) {
    return request.Post('/ticket/tapd/bug/create', data, { meta: {} })
}
