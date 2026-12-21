import { getProductListAPI } from '@/api/productManage/product.js';
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

/**
 * @description 产品名称映射全局存储
 */
export const useProductNameStore = defineStore('productName', () => {
    // 存储产品名称映射 Map<productId, productName>
    const productNameMap = ref(new Map());
    
    // 加载状态
    const loading = ref(false);
    
    // 是否已加载
    const loaded = ref(false);

    /**
     * 加载产品列表并构建名称映射
     * @param {string|number} companyId 企业ID（可选）
     * @param {boolean} forceUpdate 是否强制更新
     */
    async function fetchProducts(companyId, forceUpdate = false) {
        // 如果已加载且不强制更新，直接返回
        if (!forceUpdate && loaded.value) {
            return productNameMap.value;
        }

        // 避免重复请求
        if (loading.value) {
            return productNameMap.value;
        }

        try {
            loading.value = true;
            const result = await getProductListAPI("0");
            
            if (result.code === 0 && result.data) {
                const nameMap = new Map();
                result.data.forEach(product => {
                    nameMap.set(product.productId, product.productName);
                });
                productNameMap.value = nameMap;
                loaded.value = true;
            }
            
            return productNameMap.value;
        } catch (error) {
            console.error('获取产品列表失败:', error);
            return productNameMap.value;
        } finally {
            loading.value = false;
        }
    }

    /**
     * 获取产品名称（计算属性，自动触发加载）
     */
    const getProductName = computed(() => {
        return (productId) => {
            // 如果还没有加载数据，自动触发加载
            if (!loaded.value && !loading.value) {
                fetchProducts();
                return undefined;
            }
            return productNameMap.value.get(productId);
        };
    });

    /**
     * 手动更新产品映射
     * @param {string|number} companyId 企业ID（可选）
     */
    async function updateProducts(companyId) {
        return await fetchProducts(companyId, true);
    }

    /**
     * 清除缓存
     */
    function clearCache() {
        productNameMap.value.clear();
        loaded.value = false;
    }

    return {
        // 数据获取方法
        fetchProducts,      // 手动加载产品数据
        getProductName,     // 获取产品名称（自动触发加载）
        
        // 更新管理方法
        updateProducts,     // 强制更新产品数据
        clearCache,         // 清除缓存
        
        // 内部状态（仅供调试）
        productNameMap,
        loading,
        loaded
    };
});
