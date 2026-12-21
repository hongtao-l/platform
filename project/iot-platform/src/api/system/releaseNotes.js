import { request } from '@/utils/request.js'

// 发版记录列表
export function getReleaseNotesList(data) {
    return request.Post('/releaseNotes/list', data, { meta: {} })
}

// 创建发版记录
export function createReleaseNote(data) {
    return request.Post('/releaseNotes/create', data, { meta: {} })
}

// 更新发版记录
export function updateReleaseNote(data) {
    return request.Post('/releaseNotes/update', data, { meta: {} })
}

// 删除发版记录
export function deleteReleaseNote(id) {
    return request.Delete(`/releaseNotes/delete/${id}`, {}, { meta: {} })
}

// 获取发版记录详情
export function getReleaseNoteDetail(id) {
    return request.Get(`/releaseNotes/detail/${id}`, { meta: {} })
}
