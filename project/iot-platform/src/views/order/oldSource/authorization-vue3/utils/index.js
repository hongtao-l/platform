/**
 * 授权订单管理 - Vue 3 版本工具函数
 * 这些函数从全局方法中提取，用于独立迁移
 */

/**
 * 空值替换函数
 * 将对象或数组中的 null 和空字符串替换为 "--"
 * @param {Object|Array} obj - 需要处理的对象或数组
 * @returns {Object|Array} 处理后的对象或数组
 */
export function isNullValueReplace(obj) {
  if (obj instanceof Array) {
    obj.forEach((item) => {
      for (let key in item) {
        if (item[key] === "" || item[key] === null) {
          item[key] = "--";
        }
      }
    });
  } else {
    for (let key in obj) {
      if (obj[key] === "" || obj[key] === null) {
        obj[key] = "--";
      }
    }
  }
  return obj;
}

/**
 * 参数处理函数
 * 将对象参数转换为 URL 编码的字符串
 * @param {Object} params - 参数对象
 * @returns {string} URL 编码的参数字符串
 */
export function tansParams(params) {
  let result = '';
  for (const propName of Object.keys(params)) {
    const value = params[propName];
    var part = encodeURIComponent(propName) + "=";
    if (value !== null && value !== "" && typeof (value) !== "undefined") {
      if (typeof value === 'object') {
        for (const key of Object.keys(value)) {
          if (value[key] !== null && value[key] !== "" && typeof (value[key]) !== 'undefined') {
            let params = propName + '[' + key + ']';
            var subPart = encodeURIComponent(params) + "=";
            result += subPart + encodeURIComponent(value[key]) + "&";
          }
        }
      } else {
        result += part + encodeURIComponent(value) + "&";
      }
    }
  }
  return result;
}

/**
 * 验证是否为 blob 格式
 * @param {Blob} data - 需要验证的数据
 * @returns {Promise<boolean>} 是否为有效的 blob
 */
export async function blobValidate(data) {
  try {
    const text = await data.text();
    JSON.parse(text);
    return false;
  } catch (error) {
    return true;
  }
}
