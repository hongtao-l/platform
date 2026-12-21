import { request } from '@/utils/request.js'

export function getQuickReplies(data) {
  return request.Post('/cs/quickReply/list', data, { meta: {} })
}

export function getQuickRepliesGrouped(data) {
  return request.Post('/cs/quickReply/grouped', data, { meta: {} })
}

export function createQuickReply(data) {
  return request.Post('/cs/quickReply/create', data, { meta: {} })
}

export function updateQuickReply(data) {
  return request.Post('/cs/quickReply/update', data, { meta: {} })
}

export function deleteQuickReply(id) {
  return request.Post('/cs/quickReply/delete', { id }, { meta: {} })
}

export function getQuickReplyCategories(seatId) {
  return request.Post('/cs/quickReply/category/list', { seatId }, { meta: {} })
}

export function saveQuickReplyCategorySort(categories) {
  return request.Post('/cs/quickReply/category/sort', { categories }, { meta: {} })
}

export function uploadQuickReplyImage(file) {
  const form = new FormData()
  form.append('file', file)
  return request.Post('/cs/quickReply/image/upload', form, { meta: {} })
}

export function uploadQuickReplyVideo(file) {
  const form = new FormData()
  form.append('file', file)
  return request.Post('/cs/quickReply/video/upload', form, { meta: {} })
}
