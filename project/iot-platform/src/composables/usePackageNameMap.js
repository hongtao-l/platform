import { ref } from 'vue'
import { getAllPackages } from '@/api/packages/package.js'

/**
 * 根据企业ID加载套餐列表，提供 packageId → name 的映射
 * @param {string|number} companyId
 * @returns {{ packageNameMap, loadPackageNames, getPackageName }}
 */
export function usePackageNameMap() {
    const packageNameMap = ref({})

    async function loadPackageNames(companyId) {
        try {
            const res = await getAllPackages(companyId)
            if (res.code === 0) {
                const list = res.data?.list || res.data || []
                const map = {}
                list.forEach(item => {
                    const key = item.packageId || item.id
                    if (key) map[String(key)] = item.name || item.packageName || ''
                })
                packageNameMap.value = map
            }
        } catch { /* ignore */ }
    }

    function getPackageName(packageId) {
        if (!packageId) return ''
        return packageNameMap.value[String(packageId)] || packageId
    }

    return { packageNameMap, loadPackageNames, getPackageName }
}
