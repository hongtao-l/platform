import { request } from "@/utils/request.js"

export function getAgentList(data) {
    return request.Post("/agent/list", data, { meta: {} })
}
export function createAgent(data) {
    return request.Post("/agent/create", data, { meta: {} })
}
export function getAgentDetail(agentId) {
    return request.Get("/agent/detail", { params: { agentId }, meta: {} })
}
export function updateAgent(data) {
    return request.Post("/agent/update", data, { meta: {} })
}
export function publishAgent(data) {
    return request.Post("/agent/publish", data, { meta: {} })
}
export function offlineAgent(data) {
    return request.Post("/agent/offline", data, { meta: {} })
}
export function republishAgent(data) {
    return request.Post("/agent/republish", data, { meta: {} })
}
export function deleteAgent(agentId) {
    return request.Delete("/agent/delete", {}, { params: { agentId }, meta: {} })
}
export function updateEstimatedTokens(data) {
    return request.Post("/agent/updateEstimatedTokens", data, { meta: {} })
}
export function getCostPreview(agentId) {
    return request.Post("/agent/costPreview", { agentId }, { meta: {} })
}
export function getPublishedAgentList() {
    return request.Post("/agent/list", { status: 1, page: 1, pageSize: 999 }, { meta: {} })
}
