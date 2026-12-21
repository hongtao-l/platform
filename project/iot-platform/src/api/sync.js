import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request";

/** 获取用户信息 */
export function getInfo() {
    return request.Get("/user/info", {
        meta: {
            
        }
    });
}

/** 验证当前登录账号是否有权限操作,如企业禁用、账号禁用等 */
export function getAccountStatus() {
    const appStore = useAppStore();
    const companyId = appStore.companyId;
    return request.Get('/company/detail', {
        params: {
            companyId
        },
        meta: {
            
        }
    })
}

