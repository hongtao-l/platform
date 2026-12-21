import { request } from "@/utils/request.js";
import { useAppStore } from "@/stores/app";

/**
 * 审核系统平台
 */
export function auditSystemPlatform(data) {
    return request.Post("/app/auditSystemPlatform", data, {
        meta: {
            
        }
    });
}

/**
 * 创建应用
 */
export function createApp(data) {
    const app = useAppStore();
    return request.Post("/app/create", { ...data, companyId: data.companyId ? data.companyId : app.companyId, }, {
        meta: {
            
        }
    });
}

/**
 * 创建系统平台
 */
export function createSystemPlatform(data) {
    const app = useAppStore();
    return request.Post("/app/createSystemPlatform", { companyId: app.companyId, ...data, }, {
        meta: {

        }
    });
}

/**
 * 预生成 AppID（创建系统平台前调用，仅生成不落库）
 * cacheFor: 0 关闭 alova 对 GET 的 1 秒内存缓存，保证「重新生成」每次都是新值
 */
export function getGeneratedAppId() {
    return request.Get("/app/generateAppId", {
        cacheFor: 0,
        meta: {

        }
    });
}

/**
 * 删除应用
 */
export function deleteApp(id) {
    return request.Delete("/app/delete", {}, {
        params: { id },
        meta: {
            
        }
    });
}

/**
 * 删除系统平台
 */
export function deleteSystemPlatform(id) {
    return request.Delete("/app/deleteSystemPlatform", {}, {
        params: { id },
        meta: {
            
        }
    });
}

/**
 * 获取应用详情
 */
export function getAppDetail(id) {
    return request.Get("/app/detail", {
        params: { id },
        meta: {
            
        }
    });
}

/**
 * 获取应用详情
 */
export function getAppDetailByAppId(appCode) {
    return request.Get("/app/getByAppId", {
        params: { appCode },
        meta: {
            
        }
    });
}


/**
 * 获取应用列表(不带分页)
 */
export function getAppListAPI(companyId) {
    const app = useAppStore();
    return request.Get("/app/getAppList", {
        params: { companyId },
        meta: {
            
        }
    });
}

/**
 * 获取系统平台详情
 */
export function getSystemPlatformDetail(id) {
    return request.Get("/app/getSystemPlatformDetail", {
        params: { id },
        meta: {
            
        }
    });
}

/**
 * 获取系统平台列表 分页
 */
export function getSystemPlatformList(data) {
    return request.Post("/app/listSystemPlatform", data, {
        meta: {
            
        }
    });
}

/**
 * 获取应用列表(带分页)
 */
export function getAppPageList(data) {
    const app = useAppStore();
    return request.Post("/app/list", { companyId: app.companyId, ...data }, {
        meta: {
            
        }
    });
}

/**
 * 更新应用
 */
export function updateApp(data) {
    return request.Post("/app/update", data, {
        meta: {
            
        }
    });
}

/**
 * 更新系统平台
 */
export function updateSystemPlatform(data) {
    return request.Post("/app/updateSystemPlatform", data, {
        meta: {
            
        }
    });
}

/**
 * 获取系统平台列表（GET方式）
 */
export function getSystemPlatformListGet(appCode, extraParams = {}) {
    return request.Get("/app/getSystemPlatformByApp", {
        params: { appCode, ...extraParams },
        meta: {
            
        }
    });
}



/**
 * 提交系统平台-审核
 */
export function submitSystemPlatform(id) {
    return request.Post("/app/submitSystemPlatform", { id }, {
        meta: {
            
        }
    });
}

/**
 * 提交系统平台-审核
 */
export function getAllAppWithPlatforms(companyId) {
    const appStore = useAppStore()
    return request.Get("/app/listAppWithPlatforms", {
        params: { companyId: companyId ? companyId : appStore.companyId },
        meta: {
            
        }
    });
}


/**
 * 获取应用下载配置
 */
export function getAppDownloadConfig(appCode) {
    return request.Get("/app/downloadConfig", {
        params: { appCode },
        meta: {  },
    });
}

/**
 * 保存应用下载配置
 */
export function saveAppDownloadConfig(data) {
    return request.Post("/app/saveDownloadConfig", data, {
        meta: {  },
    });
}

/**
 * 获取App列表（根据权限过滤）
 * 平台管理 → operation_mode=2（平台代运营）status=3 的App
 * 企业权限 → operation_mode=1（企业自运营）status=3 的App
 */
export function getAppListByPermission() {
  return request.Get("/app/getAppListByPermission", {
    meta: {}
  });
}

/**
 * 修改系统平台运营方式
 */
export function updateOperationMode(data) {
    return request.Post("/app/updateOperationMode", data);
}
