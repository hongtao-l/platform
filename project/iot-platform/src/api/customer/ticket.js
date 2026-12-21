import { request } from '@/utils/request.js'

// ==================== 企业端工单 ====================
export function createTicket(data) {
    return request.Post('/ticket/create', data, { meta: {} })
}

export function getTicketList(data) {
    return request.Post('/ticket/list', data, { meta: {} })
}

export function getTicketDetail(ticketNo) {
    return request.Get(`/ticket/detail/${ticketNo}`, { meta: {} })
}

export function confirmResolvedTicket(ticketNo) {
    return request.Post(`/ticket/confirmResolved/${ticketNo}`, {}, { meta: {} })
}

export function reopenTicket(ticketNo) {
    return request.Post(`/ticket/reopen/${ticketNo}`, {}, { meta: {} })
}

export function editTicket(data) {
    return request.Put('/ticket/edit', data, { meta: {} })
}

export function deleteTicket(ticketNo) {
    return request.Post(`/ticket/delete/${ticketNo}`, {}, { meta: {} })
}

export function enterpriseCloseTicket(ticketNo) {
    return request.Post(`/ticket/enterpriseClose/${ticketNo}`, {}, { meta: {} })
}

export function addEnterpriseComment(data) {
    return request.Post('/ticket/comment/enterprise/add', data, { meta: {} })
}

// ==================== 企业端工单项目 ====================
export function getTicketProjectList(data) {
    return request.Post('/ticket/project/list', data, { meta: {} })
}

export function addTicketProject(data) {
    return request.Post('/ticket/project/add', data, { meta: {} })
}

export function updateTicketProject(data) {
    return request.Put('/ticket/project/update', data, { meta: {} })
}

export function deleteTicketProject(id) {
    return request.Post(`/ticket/project/delete/${id}`, {}, { meta: {} })
}
