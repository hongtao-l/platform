import { useAppStore } from "@/stores/app.js";
import { request } from "@/utils/request.js";
import { useCookies } from '@vueuse/integrations/useCookies'

/**
 * 登录
 * @param {string} username
 * @param {string} password
 * @param {boolean} [rememberMe=false] 是否记住我
 */
export async function login(username, password, rememberMe = false) {
    const appStore = useAppStore();
    const result = await request.Post("/auth/login", {
        username,
        password,
    }, {

        meta: {
            authRole: 'login',
            meta: {
                
            }
        },
    });
    appStore.token = result.data.access_token
    return result
}

export function logoutAPI() {
    return request.Post("/user/logout", {}, {
        meta: {
            authRole: 'logout',
            
        }
    });
}


export function refreshToken(refreshToken) {
    return request.Post("/user/refreshToken", {refreshToken}, {
        meta: {
            
        }
    });
}

