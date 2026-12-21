import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";

/**
 * @description 固件管理列表（按产品维度）
 * @param {Object} data 请求参数
 * @property {string} data.companyId 企业ID
 * @property {string} [data.productId] 产品ID
 * @property {number} [data.page] 当前页码
 * @property {number} [data.pageSize] 每页返回数量
 */
export function getFirmwareManageListAPI(data) {
    const app = useAppStore();
    return request.Post("/firmware/listManage", {
        ...data,
        companyId: data.companyId ?? app.companyId,
    }, {
        meta: {
            
        }
    });
}

/**
 * @description 获取固件物模型配置概览
 * @param {string|number} firmwareId 固件ID
 */
export function getFirmwareModelConfigOverviewAPI(firmwareId) {
    return request.Get("/firmware/modelConfig/overview", {
        meta: {  },
        params: { firmwareId },
    });
}

/**
 * @description 获取固件物模型配置版本列表（用于切换固件版本下拉框）
 * @param {string|number} firmwareId 固件ID
 */
export function getFirmwareModelConfigVersionsAPI(firmwareId) {
    return request.Get("/firmware/modelConfig/versions", {
        meta: {  },
        params: { firmwareId },
    });
}

/**
 * @description V4 读取固件物模型配置
 * @param {string|number} firmwareId 固件ID
 */
export function v4GetFirmwareCapabilityConfigAPI(firmwareId) {
    return request.Get("/thingModelV4/firmware/capability-config", {
        params: { firmwareId },
    });
}

/**
 * @description V4 保存固件物模型配置
 * @param {Object} data { firmwareId, capabilities }
 */
export function v4SaveFirmwareCapabilityConfigAPI(data) {
    return request.Post("/thingModelV4/firmware/capability-config/save", data);
}
