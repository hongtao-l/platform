import { request } from "@/utils/request.js";

/**
 * @description 获取标签模板列表
 * @param {Object} params 查询参数（含 page/pageSize/companyId）
 */
export function getLabeltemplate(params) {
    return request.Get("/produce/labelTemplate/list", {
        params,
        meta: {

        }
    });
}

/**
 * @description 获取标签模板（不分页，用于下拉选择）
 * @param {string} companyId 所属企业ID（平台创建工单时按企业过滤标签模板）
 */
export function getLabeltemplateAll(companyId) {
    return request.Get("/produce/labelTemplate/all", {
        params: companyId ? { companyId } : {},
        meta: {

        }
    });
}

/**
 * @description 获取标签模板所属企业列表（仅平台）
 * @param {Object} params 查询参数（含 page/pageSize/companyId）
 */
export function getLabelTemplateCompanyList(params) {
    return request.Get("/produce/labelTemplate/company/list", {
        params,
        meta: {

        }
    });
}

/**
 * @description 删除标签
 * @param {string} id 标签ID
 * @param {string} companyId 企业ID（平台用户操作指定企业时传入）
 */
export function deleteTag(id, companyId) {
    return request.Delete(`/produce/labelTemplate/${id}`, {
        params: companyId ? { companyId } : {},
        meta: {

        }
    });
}

/**
 * @description 编辑标签
 * @param {Object} data 编辑参数
 * @param {string} data.id 标签ID
 * @param {string} data.name 标签名称
 * @param {string} data.companyId 企业ID（平台用户操作指定企业时传入）
 */
export function editTag(data) {
    return request.Put("/produce/labelTemplate", data, {
        meta: {

        }
    });
}

/**
 * @description 检查标签是否可删除
 * @param {Object} data 检查参数
 * @param {string} data.id 标签ID
 */
export function checkdeletefTag(data) {
    return request.Delete("/produce/labelTemplate/checkDelete", {
        params: data,
        meta: {

        }
    });
}


/**
 * @description 上传标签
 * @param {File} file 文件
 * @param {string} companyId 企业ID（平台用户为指定企业导入时传入）
 */
export function uploadTag(file, companyId) {
    const fd = new FormData();
    fd.append('file', file);
    if (companyId) {
        fd.append('companyId', companyId);
    }
    return request.Post("/produce/labelTemplate/import", fd, {
        meta: {
            // requestType: 'blob',

        }
    });
}
