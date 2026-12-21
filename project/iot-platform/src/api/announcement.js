import { request } from '@/utils/request.js'

// 更新日志列表（按受众过滤+已读状态）
export function getAnnouncementList(data) {
    return request.Post('/announcement/list', data, { meta: {} })
}

// 标记单条已读
export function markAnnouncementRead(data) {
    return request.Post('/announcement/markRead', data, { meta: {} })
}

// 全部已读
export function markAllAnnouncementRead(data) {
    return request.Post('/announcement/markAllRead', data, { meta: {} })
}

// 获取未读数量
export function getUnreadCount(data) {
    return request.Post('/announcement/unreadCount', data, { meta: {} })
}
