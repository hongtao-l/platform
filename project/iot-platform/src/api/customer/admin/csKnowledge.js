import { request } from '@/utils/request.js'

export function getKnowledgeFiles(data) {
  return request.Post('/cs/admin/knowledge/file/list', data, { meta: {} })
}

export function getFileProgress(agentId, fileId) {
  return request.Post('/cs/knowledge/file/progress', { agentId, fileId }, { meta: {} })
}

export function getFileChunks(agentId, fileId) {
  return request.Post('/cs/knowledge/file/chunks', { agentId, fileId }, { meta: {} })
}

export function deleteKnowledgeFile(agentId, fileId) {
  return request.Post('/cs/admin/knowledge/file/delete', { agentId, fileId }, { meta: {} })
}

export function uploadKnowledgeFile(agentId, file, options = {}) {
  const form = new FormData()
  form.append('file', file)
  form.append('agentId', String(agentId))
  if (options.chunkingStrategy) form.append('chunkingStrategy', options.chunkingStrategy)
  if (options.chunkSize) form.append('chunkSize', String(options.chunkSize))
  if (options.chunkOverlap) form.append('chunkOverlap', String(options.chunkOverlap))
  return request.Post('/cs/admin/knowledge/file/upload', form, { meta: {} })
}

export function reviewKnowledgeCandidate(data) {
  return request.Post('/cs/knowledge/candidate/review', data, { meta: {} })
}

export function publishKnowledgeCandidates(candidateIds, companyId) {
  return request.Post('/cs/knowledge/candidate/publish', { companyId, candidateIds }, { meta: {} })
}
