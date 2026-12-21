import { request } from "@/utils/request.js"

export function getAiModelList(data) {
    return request.Post("/aiModel/list", data, { meta: {} })
}
export function createAiModel(data) {
    return request.Post("/aiModel/create", data, { meta: {} })
}
export function updateAiModel(data) {
    return request.Post("/aiModel/update", data, { meta: {} })
}
export function deleteAiModel(id) {
    return request.Post("/aiModel/delete", { id }, { meta: {} })
}
export function getAiModelDetail(id) {
    return request.Get("/aiModel/detail", { params: { id }, meta: {} })
}
export function getAiModelKeyList(modelId) {
    return request.Post("/aiModelKey/list", { modelId }, { meta: {} })
}
export function batchSaveKeys(data) {
    return request.Post("/aiModelKey/batchSave", data, { meta: {} })
}
export function getPlatformRegionList() {
    return request.Get("/aiModel/platformRegion", { meta: {} })
}
