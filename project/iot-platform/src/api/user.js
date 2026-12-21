import { useAppStore } from "@/stores/app.js";
import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";


/**
 * 修改用户昵称
 * @param {Object} data - { id, nickname }
 */
export function updateNickname(data) {
    return request.Post("/user/updateNickname", data, {
        meta: {
            
        }
    });
}

/**
 * 修改密码
 * @param {Object} data - { oldPassword, newPassword, id }
 */
export function updatePassword(data) {
    return request.Post("user/updatePassword", data, {
        meta: {
            
        }
    });
}



/**
 * 修改绑定手机号
 * @param {Object} data - { id, smsCode, newPhone, oldPhone }
 */
export function updatePhone(data) {
    return request.Post("/user/UpdatePhone", data, {
        meta: {
            
        }
    });
}

/**
 * 获取用户列表
 * @param {Object} data - { oldPassword, newPassword, confirmPassword }
 */
export function getUserList(params) {
    const app = useAppStore();
    return request.Post("/user/list", {
        ...params,
        companyId: app.companyId,
        endTime: getEndTimeStamp(params.endTime)
    }, {
        meta: {
            
        }
    });
}


/**
 * 通过手机验证码重置密码
 * @param {Object} data - { phone, smsCode, newPassword }
 */
export function resetPasswordBySms(data) {
    return request.Post("/user/resetPassword", data, {
        meta: {

        }
    });
}

/**
 * 获取操作手册URL
 * @param {string} companyId - 企业ID，"0"表示平台
 */
export function getManual(companyId) {
    return request.Get("/user/manual", {
        params: { companyId }
    });
}
