import io

p = "src/views/thing-model/CategoryCapability.vue"
s = io.open(p, encoding="utf-8").read()

start_mark = "      <!-- ===== 服务项 ===== -->"
a = s.index(start_mark)
b = s.index("    </main>")

app_panel = """      <!-- ===== APP 配置项 ===== -->
      <div v-if="activeTab === 'app'" class="flex-1 min-h-0 flex flex-col">
        <div class="p-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs">
            <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">APP 配置项</span>
            <span class="text-slate-400">{{ isTopLevelCat ? '该类目下发的 APP 配置项，产品开发「APP配置」步骤直接展示' : '继承自父级「' + parentCatName + '」，与产品开发「APP配置」步骤一致' }}</span>
          </div>
          <span class="text-xs text-slate-500">共 <strong class="font-mono text-sky-700">{{ appConfigRows.length }}</strong> 项</span>
        </div>
        <div class="flex-1 overflow-auto">
          <el-table :data="appConfigRows" class="stitch-table">
            <el-table-column label="配置项" min-width="180">
              <template #default="{ row }"><span class="cell-item-name">{{ row.name }}</span></template>
            </el-table-column>
            <el-table-column label="分组" width="90" align="center">
              <template #default="{ row }"><span class="text-xs text-slate-500">{{ row.group }}</span></template>
            </el-table-column>
            <el-table-column label="说明" min-width="300">
              <template #default="{ row }"><span class="cell-desc">{{ row.descr }}</span></template>
            </el-table-column>
            <template #empty>
              <div class="empty-box"><span>该类目未挂载 APP 配置项</span></div>
            </template>
          </el-table>
        </div>
        <footer class="h-12 border-t border-slate-200 bg-white px-5 flex items-center justify-between text-xs text-slate-500 flex-shrink-0">
          <span>共 <strong class="font-semibold text-slate-700">{{ appConfigRows.length }}</strong> 个 APP 配置项</span>
          <span class="font-mono text-[11px] text-slate-400">类目 #{{ categoryId }}</span>
        </footer>
      </div>

      <!-- ===== 产品配置项 ===== -->
      <div v-if="activeTab === 'product'" class="flex-1 min-h-0 flex flex-col">
        <div class="p-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 text-xs">
            <span class="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">产品配置项</span>
            <span class="text-slate-400">{{ isTopLevelCat ? '该类目下发的产品配置项，产品开发「产品配置」步骤直接展示' : '继承自父级「' + parentCatName + '」，与产品开发「产品配置」步骤一致' }}</span>
          </div>
          <span class="text-xs text-slate-500">共 <strong class="font-mono text-sky-700">{{ productConfigRows.length }}</strong> 项</span>
        </div>
        <div class="flex-1 overflow-auto">
          <el-table :data="productConfigRows" class="stitch-table">
            <el-table-column label="配置项" min-width="180">
              <template #default="{ row }"><span class="cell-item-name">{{ row.name }}</span></template>
            </el-table-column>
            <el-table-column label="说明" min-width="300">
              <template #default="{ row }"><span class="cell-desc">{{ row.descr }}</span></template>
            </el-table-column>
            <template #empty>
              <div class="empty-box"><span>该类目未挂载产品配置项</span></div>
            </template>
          </el-table>
        </div>
        <footer class="h-12 border-t border-slate-200 bg-white px-5 flex items-center justify-between text-xs text-slate-500 flex-shrink-0">
          <span>共 <strong class="font-semibold text-slate-700">{{ productConfigRows.length }}</strong> 个产品配置项</span>
          <span class="font-mono text-[11px] text-slate-400">类目 #{{ categoryId }}</span>
        </footer>
      </div>

      <!-- ===== 服务项 ===== -->
      <div v-if="activeTab === 'service'" class="flex-1 min-h-0 flex flex-col">
        <div class="p-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <button class="inline-flex items-center space-x-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-all" @click="openServiceDialog">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 4v16m8-8H4" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" /></svg>
              <span>关联服务</span>
            </button>
            <span class="text-xs text-slate-400">{{ isTopLevelCat ? '父级加入后，子类目自动继承，可在子类目单独移除' : '继承自父级「' + parentCatName + '」，可单独移除' }}</span>
          </div>
          <span class="text-xs text-slate-500">
            已加入 <strong class="font-mono text-sky-700">{{ serviceRows.length }}</strong> 个 · 支持
            <strong class="font-mono text-sky-700">{{ enabledServiceCount }}</strong> 个
          </span>
        </div>
        <div class="flex-1 overflow-auto">
          <el-table :data="serviceRows" class="stitch-table">
            <el-table-column label="服务ID" width="130" align="center">
              <template #default="{ row }"><code class="cell-id">{{ row.serviceId }}</code></template>
            </el-table-column>
            <el-table-column label="服务名称" min-width="200">
              <template #default="{ row }"><span class="cell-item-name">{{ row.name }}</span></template>
            </el-table-column>
            <el-table-column label="关联算法" width="100" align="center">
              <template #default="{ row }"><span class="text-xs text-slate-500">{{ (row.algorithmIds || []).length }} 个</span></template>
            </el-table-column>
            <el-table-column label="关联事件" width="100" align="center">
              <template #default="{ row }"><span class="text-xs text-slate-500">{{ (row.eventIds || []).length }} 个</span></template>
            </el-table-column>
            <el-table-column v-if="!isTopLevelCat" label="来源" width="100" align="center">
              <template #default="{ row }">
                <span v-if="row.source === 'inherited'" class="text-[11px] text-slate-500">继承自父级</span>
                <span v-else class="text-[11px] text-sky-600">本级新增</span>
              </template>
            </el-table-column>
            <el-table-column label="是否支持" width="100" align="center">
              <template #default="{ row }">
                <el-switch :model-value="row.enabled" size="small" @update:model-value="v => toggleServiceEnabled(row.id, v)" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="90" align="right">
              <template #default="{ row }">
                <button class="link-danger" @click="handleRemoveService(row)">移除</button>
              </template>
            </el-table-column>
            <template #empty>
              <div class="empty-box">
                <span>该类目暂未加入平台服务</span>
                <button class="link-action" @click="openServiceDialog">+ 关联服务</button>
              </div>
            </template>
          </el-table>
        </div>
        <footer class="h-12 border-t border-slate-200 bg-white px-5 flex items-center justify-between text-xs text-slate-500 flex-shrink-0">
          <span>已加入 <strong class="font-semibold text-slate-700">{{ serviceRows.length }}</strong> 个平台服务</span>
          <span class="font-mono text-[11px] text-slate-400">类目 #{{ categoryId }}</span>
        </footer>
      </div>
"""

s = s[:a] + app_panel + prod_panel + s[b:]
io.open(p, "w", encoding="utf-8").write(s)
print("rebuilt panels ok")
