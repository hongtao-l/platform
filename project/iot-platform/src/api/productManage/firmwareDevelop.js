import { useAppStore } from '@/stores/app.js'
import { request } from '@/utils/request.js'

/**
 * @description 获取固件物模型能力配置
 * @param {string} firmwareId 固件ID
 * @param {number} configType 配置类型
 * @param {string} [companyId] 企业ID（可选，默认取当前企业）
 */
export function getFirmwareDevelopConfigAPI(firmwareId, configType, companyId) {
    const app = useAppStore()
    return request.Get('/firmware/capabilities', {
        meta: {  },
        params: {
            firmwareId,
            companyId: companyId || app.companyId,
            configType,
        },
    })
}

/**
 * @description 保存固件开发配置（开发固件）
 * @param {Object} data 提交参数
 */
export function saveFirmwareDevelopConfigAPI(data) {
    return request.Post('/firmware/dev', data, {
        meta: {  },
    })
}

/**
 * @description 批量保存固件物模型配置（configType 1,2,3,4,5,7）
 * @param {Object} data { firmwareId, configs: [{ configType, configJson, capabilitySelectedList }] }
 */
export function saveFirmwareDevelopConfigBatchAPI(data) {
    return request.Post('/firmware/dev/batch', data, {
        meta: {  },
    })
}

/**
 * @description 获取固件所有物模型能力配置
 * @param {Object} data 请求参数
 */
export function getFirmwareAllCapabilitiesAPI(data) {
    return request.Post('/firmware/listAllCapabilities', data, {
        meta: {  },
    })
}

/**
 * @description 更新固件状态
 * @param {Object} data 请求参数
 */
export function updateFirmwareStatusAPI(data) {
    return request.Post('/firmware/updateStatus', data, {
        meta: {  },
    })
}

/**
 * @description 获取固件可选算法能力（按算法查 algorithm_capability 关系表，固件维度）
 * @param {Object} params
 * @param {number} params.AIIoTType - 算法类型ID
 * @param {number} params.firmwareId - 固件ID
 * @param {number} [params.configType=6] - 配置类型
 * @param {string} [params.companyId] - 企业ID
 */
export function getFirmwareAlgorithmCapabilitiesAPI(params) {
    return request.Get('/firmware/algorithm/capabilities', { params })
}
