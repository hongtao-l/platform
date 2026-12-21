import { request } from "@/utils/request.js";

/**
 * 登录
 * @param {string} username
 * @param {string} password
 * @param {boolean} [rememberMe=false] 是否记住我
 */
export async function login(data) {
    // 参数解构优化
    return request.Post("/user/login", {
        ...data,
    }, {
  
        meta: {
            authRole: 'login',
            
        },
    });
    // return 
}
/**
 * 获取验证码
 * @param {object} data 手机号
 */
export function getCode(data) {
    return request.Post("/user/sendCode", data, {
        meta: {
            
        }
    });
}

/**
 * 重置密码
 * @param {object} data 手机号和验证码
 */
export function resetAccountAPI(data) {
    return request.Post("/user/resetPassword", data, {
        meta: {
            
        }
    })
}

/**
 * 刷新token
 */
export function refreshToken() {
    return request.Post("/auth/refresh");
}

/**
 * 用户注册
 */
export function registerUser(data) {
    return request.Post("/user/register", data, {
        meta: {
            
        }
    })
}
/**
 * 企业认证
 */
export function registerDept(data) {
    return request.Post("/auth/register/dept", data)
}

/**
 * 重新提交注册
 */
export function reApproval(data) {
    return request.Post("/auth/register/dept", data, {
        headers: {
            isToken: true
        },
    })
}

