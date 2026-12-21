/**
 *  AccessMode 读写类型：rw、读写，ro、只读
 *  DataType  数据类型：1、Number数值型，2、Boolean布尔型，3、String字符型，4，Object对象，5，Array数组，6、eunm枚举型
 * */

export const dataTypeMap = new Map([
    ["int",
        {
            "AccessMode": "rw",
            "DataType": "int", // 数据类型
            "Name": "", // 名称
            "Identifier": "", // 标识符
            "DefaultValue": "", // 默认值
            "Description": "", // 描述
            "Max": null,   //最大值
            "Min": null, 	 //最小值
            "Step": null,  	 //步长
            "Unit": "",	 //单位
        }
    ],
    ["string",
        {
            "AccessMode": "rw",
            "DataType": "string",
            "limit": null, // 最大长度
            "Name": "", // 名称
            "Identifier": "", // 标识符
            "DefaultValue": "", // 默认值
            "Description": "", // 描述
        }
    ],
    ["boolean",
        {
            "AccessMode": "rw",
            "DataType": "boolean",
            "Enum": [
                {
                    "Name": "开启",
                    "Value": 1
                },
                {
                    "Name": "关闭",
                    "Value": 0
                }
            ],
            "Name": "", // 名称
            "Identifier": "", // 标识符
            "DefaultValue": "", // 默认值
            "Description": "", // 描述
        }
    ],
    ["enum", {
        "Name": "", // 名称
        "Identifier": "", // 标识符
        "DefaultValue": "", // 默认值
        "Description": "", // 描述
        "AccessMode": "rw",
        "DataType": "enum",
        "Enum": [],
    }],
    ["object", {
        "Name": "", // 名称
        "Identifier": "", // 标识符
        "DefaultValue": "", // 默认值
        "Description": "", // 描述
        "AccessMode": "rw",
        "DataType": "object",
        "Object": {}
    }],
    ["array", {
        "Name": "", // 名称
        "Identifier": "", // 标识符
        "DefaultValue": "[]", // 默认值
        "Description": "", // 描述
        "AccessMode": "rw",
        "DataType": "array",
        "ElementCount": null, // 元素个数
        "ElementType": "int", // 元素类型：int/string/object
        "Object": {} // 元素类型为object时的嵌套对象
    }],
]);



export function getDataType(type) {
    const kv = {
        int: "Int(数字)",
        boolean: "Boolean(布尔)",
        string: "String(字符串)",
        object: "Object(对象)",
        array: "Array(数组)",
        enum: "Enum(枚举)",
    }
    return kv[type] || "-"
}



// 包装JSON给后端
export function stringIfyAbility(json) {
    function deepProcess(node) {
        if (Array.isArray(node)) {
            return node.map(deepProcess);
        } else if (node && typeof node === 'object') {
            // 先拷贝一份，避免污染原对象
            const result = {};
            for (const key in node) {
                if (key === 'capabilityJsonKey') continue;
                result[key] = node[key];
            }

            // 处理 DataType:object（对象）—— 前端用数组展示，后端存为以 Identifier 为 key 的对象
            if (result.DataType === 'object' && Array.isArray(result.Object)) {
                const obj = {};
                for (const item of result.Object) {
                    const processed = deepProcess(item);
                    if (processed.Identifier !== undefined) {
                        obj[processed.Identifier] = processed;
                    }
                }
                result.Object = obj;
            }

            // 处理 DataType:array —— ElementType 为 object 时 Object 同上处理，否则不提交 Object 字段
            if (result.DataType === 'array') {
                if (result.ElementType === 'object' && Array.isArray(result.Object)) {
                    const obj = {};
                    for (const item of result.Object) {
                        const processed = deepProcess(item);
                        if (processed.Identifier !== undefined) {
                            obj[processed.Identifier] = processed;
                        }
                    }
                    result.Object = obj;
                } else {
                    // elementType 不是 object，不提交 Object 字段
                    delete result.Object;
                }
            } else {
                // 递归处理其它对象属性
                for (const k in result) {
                    if (typeof result[k] === 'object' && result[k] !== null) {
                        result[k] = deepProcess(result[k]);
                    }
                }
            }
            return result;
        } else {
            return node;
        }
    }
    return JSON.stringify(deepProcess(json));
}


// 解析JSON给前台编辑器
export function parseAbility(json) {
    function deepRestore(node) {
        if (Array.isArray(node)) {
            return node.map(deepRestore);
        } else if (node && typeof node === 'object') {
            const result = { ...node };

            // 还原 capabilityJsonKey
            if (typeof result.DataType !== 'undefined') {
                result.capabilityJsonKey = result.DataType;
            }

            // 还原 DataType:object（对象）
            if (result.DataType === 'object' && result.Object && typeof result.Object === 'object' && !Array.isArray(result.Object)) {
                // Object 是对象，转为数组
                const arr = [];
                for (const Identifier in result.Object) {
                    if (Object.prototype.hasOwnProperty.call(result.Object, Identifier)) {
                        arr.push(deepRestore(result.Object[Identifier]));
                    }
                }
                result.Object = arr;
            }

            // 还原 DataType:array
            if (result.DataType === 'array') {
                // 保留 ElementCount、ElementType
                result.capabilityJsonKey = 'array';
                if (result.Object && typeof result.Object === 'object' && !Array.isArray(result.Object)) {
                    const arr = [];
                    for (const Identifier in result.Object) {
                        if (Object.prototype.hasOwnProperty.call(result.Object, Identifier)) {
                            arr.push(deepRestore(result.Object[Identifier]));
                        }
                    }
                    result.Object = arr;
                }
            }

            // 递归处理其它对象属性
            for (const k in result) {
                if (
                    typeof result[k] === 'object' &&
                    result[k] !== null &&
                    k !== 'Object' &&
                    k !== 'object' &&
                    k !== 'array'
                ) {
                    result[k] = deepRestore(result[k]);
                }
            }
            return result;
        } else {
            return node;
        }
    }
    return deepRestore(typeof json === 'string' ? JSON.parse(json) : json);
}



