import { request } from "@/utils/request.js"

export function getAgentDebugList(data) {
    return request.Post("/agentDebug/list", data, { meta: {} })
}
export function runAgentDebug(data) {
    return request.Post("/agentDebug/run", data, { meta: {} })
}
export function getAgentDebugStatistics(params) {
    return request.Get("/agentDebug/statistics", { params, meta: {} })
}
