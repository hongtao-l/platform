import { getIotCategorModuleList } from "@/api/iot/standard.js";
import { getIotCategorModuleList as getIotCategorModuleCustomList } from "@/api/iot/custom.js";
import { useAppStore } from "@/stores/app.js";
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

/**
 * @description IoT 类目名称映射全局存储
 */
export const useIotCategoryNameStore = defineStore('iotCategoryName', () => {
    // 存储所有类目的名称映射 { categoryId: Map<moduleId, moduleName> }
    const categoryModuleMaps = ref(new Map());
    
    // 加载状态
    const loading = ref(new Map());

    /**
     * 获取指定类目的模块名称映射
     * @param {string|number} categoryId 类目ID
     * @param {boolean} forceUpdate 是否强制更新
     */
    async function fetchCategoryModules(categoryId, forceUpdate = false) {
        if (!categoryId) return new Map();
        
        // 如果已有缓存且不强制更新，直接返回
        if (!forceUpdate && categoryModuleMaps.value.has(categoryId)) {
            return categoryModuleMaps.value.get(categoryId);
        }

        // 避免重复请求
        if (loading.value.get(categoryId)) {
            return categoryModuleMaps.value.get(categoryId) || new Map();
        }

        try {
            loading.value.set(categoryId, true);
            const app = useAppStore();
            let moduleNames = new Map();

            // 获取标准模块
            const result = await getIotCategorModuleList(categoryId);
            
            // 企业用户需要获取自定义模块
            if (app.isCompany) {
                const resultCustom = await getIotCategorModuleCustomList(categoryId);
                if (resultCustom.data && resultCustom.data.length > 0) {
                    moduleNames = new Map(resultCustom.data.map(e => [e.id, e.name]));
                }
            }

            // 合并标准模块（不覆盖已有的自定义模块）
            if (result.data && result.data.length > 0) {
                result.data.forEach(e => {
                    if (!moduleNames.has(e.id)) {
                        moduleNames.set(e.id, e.name);
                    }
                });
            }

            // 存储到全局缓存
            categoryModuleMaps.value.set(categoryId, moduleNames);
            return moduleNames;
        } catch (error) {
            console.error(`获取类目 ${categoryId} 模块失败:`, error);
            return new Map();
        } finally {
            loading.value.delete(categoryId);
        }
    }

    /**
     * 获取指定类目的模块名称（计算属性，自动触发加载）
     * @returns {(categoryId: string|number, moduleId: string|number) => string|undefined}
     */
    const getModuleName = computed(() => {
        return (categoryId, moduleId) => {
            // 如果该 categoryId 没有缓存数据，自动触发加载
            if (categoryId && !categoryModuleMaps.value.has(categoryId)) {
                fetchCategoryModules(categoryId);
                return undefined;
            }
            const modules = categoryModuleMaps.value.get(categoryId);
            return modules ? modules.get(moduleId) : undefined;
        };
    });

    /**
     * 手动更新指定类目的模块映射
     * @param {string|number} categoryId 类目ID
     */
    async function updateCategory(categoryId) {
        return await fetchCategoryModules(categoryId, true);
    }

    /**
     * 清除指定类目的缓存
     * @param {string|number} categoryId 类目ID，不传则清除所有
     */
    function clearCache(categoryId) {
        if (categoryId) {
            categoryModuleMaps.value.delete(categoryId);
        } else {
            categoryModuleMaps.value.clear();
        }
    }

    return {
        // 数据获取方法
        fetchCategoryModules,  // 手动加载类目模块数据（支持强制更新）
        getModuleName,         // 获取模块名称（自动触发加载）
        
        // 更新管理方法
        updateCategory,        // 强制更新指定类目数据
        clearCache,           // 清除缓存（单个或全部）
        
        // 内部状态（仅供调试，一般不直接使用）
        categoryModuleMaps,
        loading
    };
});

/**
 * @description 抽取公共IOT类目名字（兼容旧版本）
 * @param {string|number} categoryId 类目Id
 * @deprecated 建议使用 useIotCategoryNameStore
 */
export async function IotCategoryNameMap(categoryId) {
    const store = useIotCategoryNameStore();
    return await store.fetchCategoryModules(categoryId);
}
