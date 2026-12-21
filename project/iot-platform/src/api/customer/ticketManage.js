import { request } from '@/utils/request.js'

// ==================== 管理后台工单 ====================
export function getTicketManageList(data) {
    return request.Post('/ticket/manage/list', data, { meta: {} })
}

export function getTicketStats() {
    return request.Get('/ticket/manage/stats', { meta: {} })
}

export function getTicketManageDetail(ticketNo) {
    return request.Get(`/ticket/manage/detail/${ticketNo}`, { meta: {} })
}

export function claimTicket(ticketNo) {
    return request.Post(`/ticket/claim/${ticketNo}`, {}, { meta: {} })
}

export function assignTicket(ticketNo, data) {
    return request.Post(`/ticket/assign/${ticketNo}`, data, { meta: {} })
}

export function releaseTicket(ticketNo) {
    return request.Post(`/ticket/release/${ticketNo}`, {}, { meta: {} })
}

export function resolveTicket(ticketNo) {
    return request.Post(`/ticket/resolve/${ticketNo}`, {}, { meta: {} })
}

export function closeTicket(ticketNo) {
    return request.Post(`/ticket/close/${ticketNo}`, {}, { meta: {} })
}

export function addTicketComment(data) {
    return request.Post('/ticket/comment/add', data, { meta: {} })
}

export function updateTicketPriority(data) {
    return request.Post('/ticket/priority/update', data, { meta: {} })
}

export function updateTicketCategory(data) {
    return request.Post('/ticket/category/update', data, { meta: {} })
}

export function editTicketManage(data) {
    return request.Put('/ticket/manage/edit', data, { meta: {} })
}

export function deleteTicketManage(ticketNo) {
    return request.Post(`/ticket/manage/delete/${ticketNo}`, {}, { meta: {} })
}

export function updateTicketIssueType(data) {
    return request.Post('/ticket/issueType/update', data, { meta: {} })
}
