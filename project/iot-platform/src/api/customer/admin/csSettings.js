import { request } from '@/utils/request.js'

// LLM
export function getLLMConfigs(data = {}) {
  return request.Post('/cs/settings/llm/list', data, { meta: {} })
}
export function createLLMConfig(data) {
  return request.Post('/cs/settings/llm/create', data, { meta: {} })
}
export function updateLLMConfig(data) {
  return request.Post('/cs/settings/llm/update', data, { meta: {} })
}
export function deleteLLMConfig(id) {
  return request.Post('/cs/settings/llm/delete', { id }, { meta: {} })
}
export function verifyLLMConfig(id) {
  return request.Post('/cs/settings/llm/verify', { id }, { meta: {} })
}

// Vector
export function getVectorConfig() {
  return request.Post('/cs/settings/vector/get', {}, { meta: {} })
}
export function saveVectorConfig(data) {
  return request.Post('/cs/settings/vector/save', data, { meta: {} })
}
export function verifyVectorConfig() {
  return request.Post('/cs/settings/vector/verify', {}, { meta: {} })
}

// S3
export function getS3Config() {
  return request.Post('/cs/settings/s3/get', {}, { meta: {} })
}
export function saveS3Config(data) {
  return request.Post('/cs/settings/s3/save', data, { meta: {} })
}
export function verifyS3Config() {
  return request.Post('/cs/settings/s3/verify', {}, { meta: {} })
}

// Sensitive words
export function getSensitiveWords(data = {}) {
  return request.Post('/cs/settings/sensitiveWord/list', data, { meta: {} })
}
export function createSensitiveWord(word) {
  return request.Post('/cs/settings/sensitiveWord/create', { word }, { meta: {} })
}
export function updateSensitiveWord(id, word) {
  return request.Post('/cs/settings/sensitiveWord/update', { id, word }, { meta: {} })
}
export function deleteSensitiveWord(id) {
  return request.Post('/cs/settings/sensitiveWord/delete', { id }, { meta: {} })
}

// Translation
export function getTranslationConfigs() {
  return request.Post('/cs/settings/translation/list', {}, { meta: {} })
}
export function createTranslationConfig(data) {
  return request.Post('/cs/settings/translation/create', data, { meta: {} })
}
export function updateTranslationConfig(data) {
  return request.Post('/cs/settings/translation/update', data, { meta: {} })
}
export function deleteTranslationConfig(id) {
  return request.Post('/cs/settings/translation/delete', { id }, { meta: {} })
}
export function verifyTranslationConfig(id) {
  return request.Post('/cs/settings/translation/verify', { id }, { meta: {} })
}
export function getTranslationLLM() {
  return request.Post('/cs/settings/translationLlm/get', {}, { meta: {} })
}
export function saveTranslationLLM(llmConfigId) {
  return request.Post('/cs/settings/translationLlm/save', { llmConfigId }, { meta: {} })
}

// External systems
export function getExternalSystems() {
  return request.Post('/cs/settings/externalSystem/list', {}, { meta: {} })
}
export function saveExternalSystem(data) {
  return request.Post('/cs/settings/externalSystem/save', data, { meta: {} })
}
export function deleteExternalSystem(id) {
  return request.Post('/cs/settings/externalSystem/delete', { id }, { meta: {} })
}
export function verifyExternalSystem(id) {
  return request.Post('/cs/settings/externalSystem/verify', { id }, { meta: {} })
}

// API keys
export function getExternalAPIKeys() {
  return request.Post('/cs/settings/apiKey/list', {}, { meta: {} })
}
export function createExternalAPIKey(data) {
  return request.Post('/cs/settings/apiKey/create', data, { meta: {} })
}
export function toggleExternalAPIKey(id, isActive) {
  return request.Post('/cs/settings/apiKey/toggle', { id, isActive }, { meta: {} })
}
export function deleteExternalAPIKey(id) {
  return request.Post('/cs/settings/apiKey/delete', { id }, { meta: {} })
}

// SMTP
export function getSMTPConfig() {
  return request.Post('/cs/settings/smtp/get', {}, { meta: {} })
}
export function saveSMTPConfig(data) {
  return request.Post('/cs/settings/smtp/save', data, { meta: {} })
}

// Alert
export function getAlertConfig(data = {}) {
  return request.Post('/cs/settings/alert/get', data, { meta: {} })
}
export function saveAlertConfig(data) {
  return request.Post('/cs/settings/alert/save', data, { meta: {} })
}

// Widget
export function getWidgetBaseUrl() {
  return request.Post('/cs/settings/widget/get', {}, { meta: {} })
}
export function saveWidgetBaseUrl(baseUrl) {
  return request.Post('/cs/settings/widget/save', { baseUrl }, { meta: {} })
}

// SSO
export function getSsoConfig() {
  return request.Post('/cs/settings/sso/get', {}, { meta: {} })
}
export function saveSsoConfig(secret) {
  return request.Post('/cs/settings/sso/save', { secret }, { meta: {} })
}
