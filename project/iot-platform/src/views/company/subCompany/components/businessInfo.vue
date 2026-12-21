<template>
  <div class="business-info">
    <!-- ===== License折扣 ===== -->
    <div class="biz-section">
      <div class="biz-section__header">
        <span class="biz-section__title">License折扣</span>
        <a-button v-if="!disabled" type="link" @click="openLicenseDialog">
          <template #icon><SettingOutlined /></template>设置
        </a-button>
      </div>
      <div class="biz-kv">
        <span class="biz-kv__label">折扣比例</span>
        <span class="biz-kv__value">{{ companyData.licenseDiscount ?? '--' }}%</span>
      </div>
    </div>

    <!-- ===== 私有化部署商务 ===== -->
    <div v-if="showDeploy" class="biz-section">
      <div class="biz-section__header">
        <span class="biz-section__title">私有化部署商务</span>
        <a-button v-if="!disabled" type="link" @click="openDeployBizDialog">
          <template #icon><EditOutlined /></template>编辑
        </a-button>
      </div>
      <div class="biz-card">
        <div class="biz-card__row">
          <span class="biz-card__label">月租费成本比</span>
          <span class="biz-card__value" :class="{ 'biz-card__value--muted': !deployBizConfig?.monthlyCostRate }">{{ fmtRate(deployBizConfig?.monthlyCostRate) }}</span>
          <span class="biz-card__hint">企业需付 = 平台成本 × 月租费成本比</span>
        </div>
        <div class="biz-card__row">
          <span class="biz-card__label">弹性云资源用量成本比</span>
          <span class="biz-card__value" :class="{ 'biz-card__value--muted': !deployBizConfig?.elasticCostRate }">{{ fmtRate(deployBizConfig?.elasticCostRate) }}</span>
          <span class="biz-card__hint">弹性账单企业需付 = 成本单价 × 弹性比 × 用量</span>
        </div>
        <div class="biz-card__footer" v-if="deployBizConfig?.updatedAt">
          最近更新 {{ deployBizConfig.updatedAt }}&ensp;操作人：{{ deployBizConfig.operatorName || '—' }}
        </div>
      </div>
    </div>

    <!-- ===== 设备流量商务（v27 按 UI 稿改为「整块浅灰卡片 + 标签在上/数值在下的横向栅格」；
         v30 移除底部「编辑入口」提示，改为表头右侧「去修改」超链） =====
         改造范围经确认**只含本区块**：License折扣 / 私有化部署商务 / 企业自收款 / 平台代收款
         四块保持原样式，故本区块标题随 UI 稿移入卡片内。
         展示口径（分→元、汇率 2 位起、国家码兜底、空态判定、跳转路由）全部收口在纯函数模块
         `./trafficBusinessDisplay.js`，模板只做渲染 —— 详见 herness 页面设计 §4.8 v27/v30。 -->
    <div class="biz-section">
      <a-spin :spinning="trafficRuleLoading">
        <div class="traffic-card">
          <div class="traffic-card__header">
            <div class="traffic-card__title">设备流量商务</div>
            <!-- 「去修改」超链：跳平台侧《设备流量商务》（收费配置管理）。
                 与同页 License折扣「设置」/ 私有化部署商务「编辑」同口径，仅平台视角（!disabled）展示 ——
                 企业自助端（certified.vue，恒 disabled=true）看不到平台页入口，避免死链/越权。 -->
            <a-button v-if="!disabled" type="link" @click="goTrafficConfig">
              <template #icon><EditOutlined /></template>去修改
            </a-button>
          </div>

          <template v-if="trafficDisplay.associated">
            <div class="traffic-grid">
              <div class="traffic-grid__item">
                <div class="traffic-grid__label">收费规则</div>
                <div class="traffic-grid__value">
                  <span class="traffic-tag traffic-tag--rule">{{ trafficDisplay.ruleName }}</span>
                </div>
              </div>

              <div class="traffic-grid__item">
                <div class="traffic-grid__label">国内单价</div>
                <div class="traffic-grid__value traffic-grid__value--stat">
                  <span class="traffic-stat__unit">¥</span>
                  <span class="traffic-stat__num">{{ trafficDisplay.domesticPrice }}</span>
                  <span class="traffic-stat__unit">/G</span>
                </div>
              </div>

              <div class="traffic-grid__item">
                <div class="traffic-grid__label">海外默认单价</div>
                <div class="traffic-grid__value traffic-grid__value--stat">
                  <span class="traffic-stat__unit">$</span>
                  <span class="traffic-stat__num">{{ trafficDisplay.overseaPrice }}</span>
                  <span class="traffic-stat__unit">/G</span>
                </div>
              </div>

              <div class="traffic-grid__item">
                <div class="traffic-grid__label">汇率（USD→CNY）</div>
                <div class="traffic-grid__value traffic-grid__value--stat">
                  <span class="traffic-stat__num">{{ trafficDisplay.exchangeRate }}</span>
                </div>
              </div>

              <div class="traffic-grid__item traffic-grid__item--wide">
                <div class="traffic-grid__label">国家精细价</div>
                <div class="traffic-grid__value">
                  <div v-if="trafficDisplay.hasCountryPrice" class="traffic-tags">
                    <span v-for="item in trafficDisplay.countryPrices" :key="item.key"
                      class="traffic-tag">{{ item.label }}</span>
                  </div>
                  <span v-else class="traffic-muted">{{ NO_COUNTRY_PRICE_TEXT }}</span>
                </div>
              </div>
            </div>
          </template>

          <a-alert v-else type="warning" show-icon :closable="false" :title="trafficEmptyText" />
        </div>
      </a-spin>
    </div>

    <!-- ===== 赠送套餐 ===== -->
    <div v-if="showPricing" class="biz-section">
      <div class="biz-section__header">
        <span class="biz-section__title">赠送套餐 — 套餐底价扣除配置</span>
        <a-button v-if="!disabled" type="link" @click="openGiftDialog">
          <template #icon><EditOutlined /></template>编辑
        </a-button>
      </div>

      <div class="biz-card">
        <div class="biz-card__row">
          <span class="biz-card__label">扣除状态</span>
          <span class="biz-status" :class="giftConfig?.isDeductBasePrice ? 'is-on' : 'is-off'">
            <i class="biz-status__dot"></i>
            {{ giftConfig?.isDeductBasePrice ? '扣除' : '不扣除' }}
          </span>
          <span class="biz-card__hint">赠送套餐开通时实时从企业《消费账户》扣除</span>
        </div>
        <div class="biz-card__row" v-if="giftConfig?.isDeductBasePrice">
          <span class="biz-card__label">扣除打折比例</span>
          <span class="biz-card__value">{{ fmtPercent(giftConfig?.basePriceRate) }}</span>
          <span class="biz-card__hint">不打折 = 100%</span>
        </div>
        <div class="biz-card__footer" v-if="giftConfig?.updatedAt">
          最近更新 {{ fmtUnix(giftConfig.updatedAt) }}&ensp;操作人：{{ giftConfig.operatorName || '—' }}
        </div>
      </div>
    </div>

    <!-- ===== App企业自收款 ===== -->
    <div v-if="showPricing" class="biz-section">
      <div class="biz-section__header">
        <span class="biz-section__title">App企业自收款 — 商务配置</span>
        <a-button v-if="!disabled" type="link" @click="openDefaultDialog(1)">
          <template #icon><EditOutlined /></template>编辑
        </a-button>
      </div>

      <div class="biz-card">
        <div class="biz-card__row">
          <span class="biz-card__label">扣除状态</span>
          <span class="biz-status" :class="selfPayDefault?.isDeductBasePrice ? 'is-on' : 'is-off'">
            <i class="biz-status__dot"></i>
            {{ selfPayDefault?.isDeductBasePrice ? '扣除' : '不扣除' }}
          </span>
          <span class="biz-card__hint">企业《消费账户》实时扣除</span>
        </div>
        <div class="biz-card__row" v-if="selfPayDefault?.isDeductBasePrice">
          <span class="biz-card__label">扣除打折比例</span>
          <span class="biz-card__value">{{ fmtPercent(selfPayDefault?.basePriceRate) }}</span>
          <span class="biz-card__hint">不打折 = 100%</span>
        </div>
        <div class="biz-card__row">
          <span class="biz-card__label">抽佣</span>
          <template v-if="selfPayDefault?.isCommission">
            <span class="biz-card__value biz-card__value--accent">{{ selfPayDefault.commissionRate }}%</span>
            <span class="biz-card__hint">将在《消费账户》一次扣除账期内抽佣金额</span>
          </template>
          <span v-else class="biz-card__value biz-card__value--muted">不抽佣</span>
        </div>
        <div class="biz-card__row" v-if="selfPayDefault?.isCommission">
          <span class="biz-card__label">抽佣扣手续费</span>
          <span class="biz-status" :class="selfPayDefault?.isDeductPaymentFee ? 'is-on' : 'is-off'">
            <i class="biz-status__dot"></i>
            {{ selfPayDefault?.isDeductPaymentFee ? '扣除' : '不扣除' }}
          </span>
          <a-tooltip v-if="selfPayDefault?.isDeductPaymentFee" placement="top">
            <template #title>
              <div class="fee-tooltip-text" style="white-space: pre-line; line-height: 20px">{{ formatFeeListText(selfPayDefault.paymentChannelFees) || '未配置，按 0 计算' }}</div>
            </template>
            <span class="biz-card__hint">
              抽佣基数已扣手续费 · {{ countConfiguredFees(selfPayDefault.paymentChannelFees) }} 个支付方式已配置
            </span>
          </a-tooltip>
          <span v-else class="biz-card__hint">手续费不参与抽佣基数计算</span>
        </div>
        <div class="biz-card__row" v-if="!disabled && selfPayDefault?.remark">
          <span class="biz-card__label">备注</span>
          <span class="biz-card__value">{{ selfPayDefault.remark }}</span>
        </div>
        <div class="biz-card__footer" v-if="selfPayDefault?.updatedAt">
          最近更新 {{ fmtUnix(selfPayDefault.updatedAt) }}&ensp;操作人：{{ selfPayDefault.operatorName || '—' }}
        </div>
      </div>

      <!-- App 子表 -->
      <div class="biz-sub">
        <div class="biz-sub__header">
          <span class="biz-sub__title">App 应用单独配置</span>
          <a-button v-if="!disabled" type="link" @click="openAppDialog(1)">
            <template #icon><PlusOutlined /></template>添加App配置
          </a-button>
        </div>
        <a-table v-if="selfPayApps.length" :data-source="selfPayApps" :columns="selfPayColumns" bordered size="small" class="biz-table" :scroll="{ x: 900 }">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'isDeductBasePrice'">
              <span class="biz-status biz-status--sm" :class="record.isDeductBasePrice ? 'is-on' : 'is-off'">
                <i class="biz-status__dot"></i>
                {{ record.isDeductBasePrice ? '扣除' : '不扣除' }}
              </span>
            </template>
            <template v-else-if="column.key === 'basePriceRate'">
              {{ record.isDeductBasePrice ? fmtPercent(record.basePriceRate) : '—' }}
            </template>
            <template v-else-if="column.key === 'commissionRate'">
              <template v-if="record.isCommission">
                <span class="biz-table__accent">{{ record.commissionRate }}%</span>
              </template>
              <span v-else class="biz-table__muted">不抽佣</span>
            </template>
            <template v-else-if="column.key === 'isDeductPaymentFee'">
              <template v-if="record.isCommission">
                <span class="biz-status biz-status--sm" :class="record.isDeductPaymentFee ? 'is-on' : 'is-off'">
                  <i class="biz-status__dot"></i>
                  {{ record.isDeductPaymentFee ? '扣除' : '不扣除' }}
                </span>
                <span v-if="record.isDeductPaymentFee" class="biz-table__muted ml-4">
                  ({{ countConfiguredFees(record.paymentChannelFees) }})
                </span>
              </template>
              <span v-else class="biz-table__muted">—</span>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space size="small">
                <a-button type="link" @click="editAppConfig(record)">
                  <template #icon><EditOutlined /></template>编辑
                </a-button>
                <a-button type="link" danger @click="confirmDeleteApp(record)">
                  <template #icon><DeleteOutlined /></template>删除
                </a-button>
              </a-space>
            </template>
          </template>
        </a-table>
        <div class="biz-sub__tip">ℹ 未配置的 App 遵循企业默认配置</div>
      </div>
    </div>

    <!-- ===== App平台代收款 ===== -->
    <div v-if="showPricing" class="biz-section">
      <div class="biz-section__header">
        <span class="biz-section__title">App平台代收款 — 商务配置</span>
        <a-button v-if="!disabled" type="link" @click="openDefaultDialog(2)">
          <template #icon><EditOutlined /></template>编辑
        </a-button>
      </div>

      <div class="biz-card">
        <div class="biz-card__row">
          <span class="biz-card__label">扣除状态</span>
          <span class="biz-status" :class="platformDefault?.isDeductBasePrice ? 'is-on' : 'is-off'">
            <i class="biz-status__dot"></i>
            {{ platformDefault?.isDeductBasePrice ? '扣除' : '不扣除' }}
          </span>
          <span class="biz-card__hint">出账到《收益账户》时扣除</span>
        </div>
        <div class="biz-card__row" v-if="platformDefault?.isDeductBasePrice">
          <span class="biz-card__label">扣除打折比例</span>
          <span class="biz-card__value">{{ fmtPercent(platformDefault?.basePriceRate) }}</span>
          <span class="biz-card__hint">不打折 = 100%</span>
        </div>
        <div class="biz-card__row">
          <span class="biz-card__label">抽佣</span>
          <template v-if="platformDefault?.isCommission">
            <span class="biz-card__value biz-card__value--accent">{{ platformDefault.commissionRate }}%</span>
            <span class="biz-card__hint">抽取佣金后按账期下发《收益账户》</span>
          </template>
          <span v-else class="biz-card__value biz-card__value--muted">不抽佣</span>
        </div>
        <div class="biz-card__row" v-if="platformDefault?.isCommission">
          <span class="biz-card__label">抽佣扣手续费</span>
          <span class="biz-status" :class="platformDefault?.isDeductPaymentFee ? 'is-on' : 'is-off'">
            <i class="biz-status__dot"></i>
            {{ platformDefault?.isDeductPaymentFee ? '扣除' : '不扣除' }}
          </span>
          <a-tooltip v-if="platformDefault?.isDeductPaymentFee" placement="top">
            <template #title>
              <div class="fee-tooltip-text" style="white-space: pre-line; line-height: 20px">{{ formatFeeListText(platformDefault.paymentChannelFees) || '未配置，按 0 计算' }}</div>
            </template>
            <span class="biz-card__hint">
              抽佣基数已扣手续费 · {{ countConfiguredFees(platformDefault.paymentChannelFees) }} 个支付方式已配置
            </span>
          </a-tooltip>
          <span v-else class="biz-card__hint">手续费不参与抽佣基数计算</span>
        </div>
        <div class="biz-card__row" v-if="!disabled && platformDefault?.remark">
          <span class="biz-card__label">备注</span>
          <span class="biz-card__value">{{ platformDefault.remark }}</span>
        </div>
        <div class="biz-card__footer" v-if="platformDefault?.updatedAt">
          最近更新 {{ fmtUnix(platformDefault.updatedAt) }}&ensp;操作人：{{ platformDefault.operatorName || '—' }}
        </div>
      </div>

      <!-- App 子表 -->
      <div class="biz-sub">
        <div class="biz-sub__header">
          <span class="biz-sub__title">App 应用单独配置</span>
          <a-button v-if="!disabled" type="link" @click="openAppDialog(2)">
            <template #icon><PlusOutlined /></template>添加App配置
          </a-button>
        </div>
        <a-table v-if="platformApps.length" :data-source="platformApps" :columns="platformColumns" bordered size="small" class="biz-table" :scroll="{ x: 1100 }">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'isDeductBasePrice'">
              <span class="biz-status biz-status--sm" :class="record.isDeductBasePrice ? 'is-on' : 'is-off'">
                <i class="biz-status__dot"></i>
                {{ record.isDeductBasePrice ? '扣除' : '不扣除' }}
              </span>
            </template>
            <template v-else-if="column.key === 'basePriceRate'">
              {{ record.isDeductBasePrice ? fmtPercent(record.basePriceRate) : '—' }}
            </template>
            <template v-else-if="column.key === 'commissionRate'">
              <template v-if="record.isCommission">
                <span class="biz-table__accent">{{ record.commissionRate }}%</span>
              </template>
              <span v-else class="biz-table__muted">不抽佣</span>
            </template>
            <template v-else-if="column.key === 'isDeductPaymentFee'">
              <template v-if="record.isCommission">
                <span class="biz-status biz-status--sm" :class="record.isDeductPaymentFee ? 'is-on' : 'is-off'">
                  <i class="biz-status__dot"></i>
                  {{ record.isDeductPaymentFee ? '扣除' : '不扣除' }}
                </span>
                <span v-if="record.isDeductPaymentFee" class="biz-table__muted ml-4">
                  ({{ countConfiguredFees(record.paymentChannelFees) }})
                </span>
              </template>
              <span v-else class="biz-table__muted">—</span>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space size="small">
                <a-button type="link" @click="editAppConfig(record)">
                  <template #icon><EditOutlined /></template>编辑
                </a-button>
                <a-button type="link" danger @click="confirmDeleteApp(record)">
                  <template #icon><DeleteOutlined /></template>删除
                </a-button>
              </a-space>
            </template>
          </template>
        </a-table>
        <div class="biz-sub__tip">ℹ 未配置的 App 遵循企业默认配置</div>
      </div>
    </div>

    <!-- ===== License折扣弹窗 ===== -->

    <a-modal v-model:open="licenseDialogVisible" title="设置License折扣" :width="480" @afterClose="resetForm">
      <a-alert type="info" show-icon :closable="false" class="mb-20">
        <template #title>
          当前折扣为 <strong>{{ companyData.licenseDiscount ?? '--' }}%</strong>，调整后立即生效。
        </template>
      </a-alert>
      <a-form :model="form" layout="vertical" class="biz-dialog-form">
        <a-form-item label="License采购折扣">
          <a-input-number v-model:value="form.licenseDiscount" :min="0" :max="100" :precision="0" />
          <span class="ml-8">%</span>
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space size="small">
          <a-button @click="licenseDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="submitLoading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- ===== 私有化部署商务编辑弹窗 ===== -->
    <a-modal v-model:open="deployBizDialogVisible" :title="`设置私有化部署商务 - ${companyData.name}`" :width="520"
      @afterClose="resetDeployBizForm" class="biz-dialog">
      <a-alert type="info" show-icon :closable="false" class="mb-20">
        <template #title>
          未配置（留空或 0）时，该企业的私有化部署审核与升配将无法通过。此配置仅平台可见，企业侧无感知。
        </template>
      </a-alert>
      <a-form :model="deployBizForm" layout="vertical" class="biz-dialog-form">
        <a-form-item label="月租费成本比（倍数）" required>
          <div class="biz-rate-input">
            <a-input-number v-model:value="deployBizForm.monthlyCostRate" :min="0.0001" :precision="4" :step="0.1"
              style="width: 200px" placeholder="必填，需大于 0" />
            <span class="biz-rate-unit">倍</span>
          </div>
          <div class="biz-form-hint">企业需付/月 = 平台成本/月 × 此倍数，如平台成本 1000、填 1.5 则企业需付 1500</div>
        </a-form-item>
        <a-form-item label="弹性云资源用量成本比（倍数）" required>
          <div class="biz-rate-input">
            <a-input-number v-model:value="deployBizForm.elasticCostRate" :min="0.0001" :precision="4" :step="0.1"
              style="width: 200px" placeholder="必填，需大于 0" />
            <span class="biz-rate-unit">倍</span>
          </div>
          <div class="biz-form-hint">企业需付单价 = 成本单价 × 此倍数</div>
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="deployBizDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="deployBizSaving" @click="saveDeployBizConfig"><template #icon><SaveOutlined /></template>保存</a-button>
      </template>
    </a-modal>

    <!-- ===== 默认配置编辑弹窗 ===== -->
    <a-modal v-model:open="defaultDialogVisible" :title="`商务配置 - ${companyData.name}`" :width="520"
      @afterClose="resetDefaultForm" class="biz-dialog">
      <div class="biz-dialog__subtitle">
        {{ defaultForm.paymentMethod === 1 ? 'App企业自收款' : 'App平台代收款' }} · 企业默认策略
      </div>

      <a-form :model="defaultForm" layout="vertical" class="biz-dialog-form">
        <a-form-item label="是否扣除套餐底价" required>
          <a-switch v-model:checked="defaultForm.isDeductBasePrice" :checked-value="1" :un-checked-value="0"
            checked-children="扣除" un-checked-children="不扣" />
        </a-form-item>
        <a-form-item label="打折比例" v-if="defaultForm.isDeductBasePrice" required>
          <a-input-number v-model:value="defaultForm.basePriceRate" :min="0.01" :max="100" :precision="2" :step="1"
            style="width: 160px" />
          <span class="ml-8 unit">%</span>
          <div class="biz-form-hint">
            <p>实际扣除金额 = 套餐底价 × 打折比例</p>
            <p>{{ defaultForm.paymentMethod === 1 ? '底价在订单产生时实时从企业《消费账户》扣除' : '出账到《收益账户》时扣除' }}</p>
          </div>
        </a-form-item>

        <a-form-item label="是否抽佣">
          <a-switch v-model:checked="defaultForm.isCommission" :checked-value="1" :un-checked-value="0"
            checked-children="是" un-checked-children="否" @change="(val) => onCommissionToggle(defaultForm, val)" />
        </a-form-item>
        <a-form-item label="抽佣比例" v-if="defaultForm.isCommission" required>
          <a-input-number v-model:value="defaultForm.commissionRate" :min="0.01" :max="100" :precision="2" :step="1"
            style="width: 160px" />
          <span class="ml-8 unit">%</span>
        </a-form-item>

        <template v-if="defaultForm.isCommission">
          <a-alert type="info" show-icon :closable="false" class="mb-16"
            title="以下手续费仅在抽取佣金时从抽佣基数中扣除，不产生独立扣款" />
          <a-form-item label="抽佣时扣除支付手续费">
            <a-switch v-model:checked="defaultForm.isDeductPaymentFee" :checked-value="1" :un-checked-value="0"
              checked-children="扣除" un-checked-children="不扣" />
            <div v-if="defaultForm.isDeductPaymentFee" class="biz-form-hint">
              <p>扣除后：抽佣基数 = 订单实付金额 − 底价扣减额 − 支付手续费</p>
              <div>
                已配置 {{ countConfiguredFees(defaultForm.paymentChannelFees) }} 个支付方式
                <a-button type="link" size="small" @click="openFeeDialog('default')">设置费率</a-button>
              </div>
            </div>
          </a-form-item>
        </template>

        <a-form-item label="备注">
          <a-textarea v-model:value="defaultForm.remark" :rows="3" :maxlength="200" show-count
            placeholder="记录商务谈判背景、特殊约定等（选填）" />
        </a-form-item>
      </a-form>

      <template #footer>
        <div class="biz-dialog__footer">
          <a-button @click="defaultDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="defaultSaving" @click="saveDefaultConfig"><template #icon><SaveOutlined /></template>保存</a-button>
        </div>
      </template>
    </a-modal>

    <!-- ===== App配置编辑弹窗 ===== -->
    <a-modal v-model:open="appDialogVisible" :title="appDialogTitle" :width="560" @afterClose="resetAppForm"
      class="biz-dialog">
      <div class="biz-dialog__subtitle" v-if="!isEditingApp">
        {{ appForm.paymentMethod === 1 ? 'App企业自收款' : 'App平台代收款' }} · 为指定 App 设置独立策略
      </div>
      <div class="biz-dialog__subtitle" v-else>
        {{ appForm.paymentMethod === 1 ? 'App企业自收款' : 'App平台代收款' }} · 修改 {{ appForm.appCode }} 的独立策略
      </div>

      <a-form :model="appForm" layout="vertical" class="biz-dialog-form">
        <a-form-item label="选择App" required>
          <a-select v-model:value="appForm.appCode" placeholder="请选择App" show-search :option-filter-prop="['label', 'value']"
            :disabled="isEditingApp" style="width: 100%" :options="availableAppOptions"
            :option-render="availableAppOptionRender" />
        </a-form-item>

        <a-form-item label="是否扣除套餐底价" required>
          <a-switch v-model:checked="appForm.isDeductBasePrice" :checked-value="1" :un-checked-value="0"
            checked-children="扣除" un-checked-children="不扣" />
        </a-form-item>
        <a-form-item label="打折比例" v-if="appForm.isDeductBasePrice" required>
          <a-input-number v-model:value="appForm.basePriceRate" :min="0.01" :max="100" :precision="2" :step="1"
            style="width: 160px" />
          <span class="ml-8 unit">%</span>
          <div class="biz-form-hint">
            实际扣除金额 = 套餐底价 × 打折比例<br />
            <span class="biz-form-hint__em">该配置将覆盖企业默认策略，仅对该App生效</span>
          </div>
        </a-form-item>

        <a-form-item label="是否抽佣">
          <a-switch v-model:checked="appForm.isCommission" :checked-value="1" :un-checked-value="0"
            checked-children="是" un-checked-children="否" @change="(val) => onCommissionToggle(appForm, val)" />
        </a-form-item>
        <a-form-item label="抽佣比例" v-if="appForm.isCommission" required>
          <a-input-number v-model:value="appForm.commissionRate" :min="0.01" :max="100" :precision="2" :step="1"
            style="width: 160px" />
          <span class="ml-8 unit">%</span>
        </a-form-item>

        <template v-if="appForm.isCommission">
          <a-alert type="info" show-icon :closable="false" class="mb-16"
            title="以下手续费仅在抽取佣金时从抽佣基数中扣除，不产生独立扣款" />
          <a-form-item label="抽佣时扣除支付手续费">
            <a-switch v-model:checked="appForm.isDeductPaymentFee" :checked-value="1" :un-checked-value="0"
              checked-children="扣除" un-checked-children="不扣" />
            <div v-if="appForm.isDeductPaymentFee" class="biz-form-hint">
              <p>扣除后：抽佣基数 = 订单实付金额 − 底价扣减额 − 支付手续费</p>
              <div>
                已配置 {{ countConfiguredFees(appForm.paymentChannelFees) }} 个支付方式
                <a-button type="link" size="small" @click="openFeeDialog('app')">设置费率</a-button>
              </div>
            </div>
          </a-form-item>
        </template>
      </a-form>

      <template #footer>
        <div class="biz-dialog__footer">
          <a-button @click="appDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="appSaving" @click="saveAppConfig"><template #icon><SaveOutlined /></template>保存</a-button>
        </div>
      </template>
    </a-modal>

    <!-- ===== 支付方式手续费弹窗 ===== -->
    <PaymentFeeDialog
      v-model="feeDialogVisible"
      :fees="feeDialogFees"
      @confirm="handleFeeConfirm"
    />

    <!-- ===== 赠送套餐配置编辑弹窗 ===== -->
    <a-modal v-model:open="giftDialogVisible" :title="`赠送套餐扣底价配置 - ${companyData.name}`" :width="520"
      @afterClose="resetGiftForm" class="biz-dialog">
      <div class="biz-dialog__subtitle">赠送套餐 · 企业策略</div>

      <a-form :model="giftForm" layout="vertical" class="biz-dialog-form">
        <a-form-item label="是否扣除套餐底价" required>
          <a-switch v-model:checked="giftForm.isDeductBasePrice" :checked-value="1" :un-checked-value="0"
            checked-children="扣除" un-checked-children="不扣" />
        </a-form-item>
        <a-form-item label="打折比例" v-if="giftForm.isDeductBasePrice" required>
          <a-input-number v-model:value="giftForm.basePriceRate" :min="0.01" :max="100" :precision="2" :step="1"
            style="width: 160px" />
          <span class="ml-8 unit">%</span>
          <div class="biz-form-hint">
            <p>实际扣除金额 = 套餐底价 × 打折比例</p>
            <p>赠送套餐开通时实时从企业《消费账户》扣除</p>
          </div>
        </a-form-item>
      </a-form>

      <template #footer>
        <div class="biz-dialog__footer">
          <a-button @click="giftDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="giftSaving" @click="saveGiftConfig"><template #icon><SaveOutlined /></template>保存</a-button>
        </div>
      </template>
    </a-modal>

    <!-- ===== 删除确认弹窗 ===== -->
    <a-modal v-model:open="deleteDialogVisible" title="确认删除" :width="440">
      <div class="biz-delete-confirm">
        <p class="biz-delete-confirm__title">
          确认删除 <strong>{{ deleteTarget?.appName }}</strong> 的独立商务配置？
        </p>
        <p class="biz-delete-confirm__desc">删除后，该 App 的订单将回退到企业默认配置：</p>
        <div class="biz-delete-confirm__desc">
          <div>底价：{{ deleteFallbackDefault?.isDeductBasePrice ? `扣除 ${fmtPercent(deleteFallbackDefault?.basePriceRate)}` : '不扣除' }}</div>
          <div v-if="deleteFallbackDefault?.isCommission">
            抽佣扣手续费：
            {{ deleteFallbackDefault?.isDeductPaymentFee ? `扣除（${countConfiguredFees(deleteFallbackDefault?.paymentChannelFees)}）` : '不扣除' }}
          </div>
          <div>抽佣：{{ deleteFallbackDefault?.isCommission ? `${deleteFallbackDefault?.commissionRate}%` : '不抽佣' }}</div>
        </div>
      </div>
      <template #footer>
        <a-button @click="deleteDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" danger :loading="deleteSaving" @click="doDeleteApp"><template #icon><DeleteOutlined /></template>确认删除</a-button>
      </template>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, watch, computed, h } from 'vue'
import { useRouter } from 'vue-router'
import { App, Tag } from 'antdv-next'
import { PlusOutlined, SettingOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { submitUpdateCompanyAPI } from '@/api/company'
import { getAppListAPI } from '@/api/app/index.js'
import { getCompanyTrafficConfigInfo } from '@/api/finance/traffic.js'
import {
  normalizeTrafficBusiness,
  resolveTrafficEmptyText,
  NO_COUNTRY_PRICE_TEXT,
  TRAFFIC_CONFIG_ROUTE,
} from './trafficBusinessDisplay.js'
import {
  getCompanyBusinessConfig,
  saveCompanyBusinessConfig,
  saveCompanyBusinessConfigApp,
  saveCompanyBusinessConfigGift,
  deleteCompanyBusinessConfigApp,
  getDeployBusinessConfig,
  saveDeployBusinessConfig,
} from '@/api/company/businessConfig.js'
import PaymentFeeDialog from './PaymentFeeDialog.vue'
import {
  countConfiguredFees,
  formatFeeListText,
} from './paymentFeeChannels.js'

const { message } = App.useApp()
const props = defineProps({ companyData: Object, disabled: Boolean, showPricing: { type: Boolean, default: true }, showDeploy: { type: Boolean, default: true } })
const emit = defineEmits(['reset'])

// ===== 工具函数 =====
function fmtUnix(ts) {
  if (!ts) return ''
  return new Date(ts * 1000).toLocaleString('zh-CN', { hour12: false })
}
function fmtPercent(val) {
  if (val === undefined || val === null) return '100.00%'
  return Number(val).toFixed(2) + '%'
}
function fmtRate(val) {
  if (!val) return '未配置'
  return Number(val).toFixed(4)
}

// ===== License折扣 =====
const licenseDialogVisible = ref(false)
const submitLoading = ref(false)
const form = ref({ licenseDiscount: 100 })

function openLicenseDialog() {
  form.value.licenseDiscount = props.companyData.licenseDiscount ?? 100
  licenseDialogVisible.value = true
}
function resetForm() {
  form.value.licenseDiscount = 100
}
async function handleSubmit() {
  submitLoading.value = true
  try {
    const res = await submitUpdateCompanyAPI({ ...props.companyData, licenseDiscount: form.value.licenseDiscount })
    if (res.code === 0) {
      message.success('License折扣设置成功')
      licenseDialogVisible.value = false
      emit('reset')
    }
  } finally { submitLoading.value = false }
}

// ===== 商务配置数据 =====
const selfPayLoading = ref(false)
const platformLoading = ref(false)
const selfPayDefault = ref(null)
const selfPayApps = ref([])
const platformDefault = ref(null)
const platformApps = ref([])
const giftConfig = ref(null)

// 两个 App 子表共用除操作列外的列，操作列按 disabled 动态追加
const baseAppColumns = [
  { title: 'App名称', dataIndex: 'appName', key: 'appName', width: 120, ellipsis: true },
  { title: '扣除状态', key: 'isDeductBasePrice', width: 200, align: 'center' },
  { title: '底价折扣', key: 'basePriceRate', width: 200, align: 'center' },
  { title: '抽佣', key: 'commissionRate', width: 200, align: 'center' },
]
const feeAppColumn = { title: '抽佣扣手续费', key: 'isDeductPaymentFee', width: 220, align: 'center' }
const selfPayColumns = computed(() => [
  ...baseAppColumns,
  feeAppColumn,
  ...(!props.disabled ? [{ title: '操作', key: 'action', width: 200, align: 'center', fixed: 'right' }] : []),
])
const platformColumns = computed(() => [
  ...baseAppColumns,
  feeAppColumn,
  ...(!props.disabled ? [{ title: '操作', key: 'action', width: 200, align: 'center', fixed: 'right' }] : []),
])

async function loadBusinessConfig() {
  const companyId = props.companyData?.companyId
  if (!companyId) return
  selfPayLoading.value = true
  platformLoading.value = true
  try {
    const res = await getCompanyBusinessConfig({ companyId })
    if (res.code === 0) {
      selfPayDefault.value = res.data.selfPayDefault || null
      selfPayApps.value = res.data.selfPayApps || []
      platformDefault.value = res.data.platformDefault || null
      platformApps.value = res.data.platformApps || []
      giftConfig.value = res.data.giftConfig || null
    }
  } finally {
    selfPayLoading.value = false
    platformLoading.value = false
  }
}
// ===== 设备流量商务（只读） =====
// 注意：必须声明在下方 immediate watch 之前，否则 immediate 回调触发时变量仍处于 TDZ
const trafficRuleLoading = ref(false)
const trafficRule = ref({ associated: false, countryPrice: [] })

// 展示模型由纯函数模块归一化（分→元 / 汇率 2 位起 / 国家码兜底 / 空态回落），
// 模板只渲染结果 —— 这些换算出错不会报错，只会把错值显示给运营，故全部由单测钉住。
const trafficDisplay = computed(() => normalizeTrafficBusiness(trafficRule.value))
// 未关联文案按视角切换：企业自助端（disabled=true）与平台端措辞不同
const trafficEmptyText = computed(() => resolveTrafficEmptyText(props.disabled))

// 「去修改」跳转平台侧《设备流量商务》（收费配置管理）页
const router = useRouter()
function goTrafficConfig() {
  router.push({ path: TRAFFIC_CONFIG_ROUTE })
}

async function loadTrafficRule() {
  const companyId = props.companyData?.companyId
  if (!companyId) return
  trafficRuleLoading.value = true
  try {
    const res = await getCompanyTrafficConfigInfo({ companyId })
    if (res.code === 0) {
      trafficRule.value = res.data || { associated: false, countryPrice: [] }
    }
  } finally {
    trafficRuleLoading.value = false
  }
}

watch(() => props.companyData?.companyId, (id) => {
  if (id) {
    loadBusinessConfig()
    loadTrafficRule()
  }
}, { immediate: true })

// ===== 私有化部署商务配置 =====
const deployBizConfig = ref(null)
const deployBizDialogVisible = ref(false)
const deployBizSaving = ref(false)
const deployBizForm = ref({ monthlyCostRate: 0, elasticCostRate: 0 })

async function loadDeployBizConfig() {
  const companyId = props.companyData?.companyId
  if (!companyId) return
  try {
    const res = await getDeployBusinessConfig({ companyId })
    if (res.code === 0) {
      deployBizConfig.value = res.data.config || null
    }
  } catch {
    deployBizConfig.value = null
  }
}
watch(() => props.companyData?.companyId, (id) => { if (id) loadDeployBizConfig() }, { immediate: true })

function openDeployBizDialog() {
  deployBizForm.value = {
    monthlyCostRate: deployBizConfig.value?.monthlyCostRate ?? 0,
    elasticCostRate: deployBizConfig.value?.elasticCostRate ?? 0,
  }
  deployBizDialogVisible.value = true
}
function resetDeployBizForm() {
  deployBizForm.value = { monthlyCostRate: 0, elasticCostRate: 0 }
}
async function saveDeployBizConfig() {
  const monthly = Number(deployBizForm.value.monthlyCostRate)
  const elastic = Number(deployBizForm.value.elasticCostRate)
  if (!monthly || monthly <= 0) {
    message.error('月租费成本比必填，且需大于 0')
    return
  }
  if (!elastic || elastic <= 0) {
    message.error('弹性云资源用量成本比必填，且需大于 0')
    return
  }
  deployBizSaving.value = true
  try {
    const res = await saveDeployBusinessConfig({
      companyId: props.companyData.companyId,
      monthlyCostRate: monthly,
      elasticCostRate: elastic,
    })
    if (res.code === 0) {
      message.success('私有化部署商务配置已保存')
      deployBizDialogVisible.value = false
      loadDeployBizConfig()
    } else {
      message.error(res.msg || '保存失败')
    }
  } finally { deployBizSaving.value = false }
}

// ===== 默认配置弹窗 =====
const defaultDialogVisible = ref(false)
const defaultSaving = ref(false)
const defaultForm = ref({ paymentMethod: 1, isDeductBasePrice: 1, basePriceRate: 100, isCommission: 0, commissionRate: 0, isDeductPaymentFee: 0, paymentChannelFees: [], remark: '' })

function openDefaultDialog(paymentMethod) {
  const c = paymentMethod === 1 ? selfPayDefault.value : platformDefault.value
  defaultForm.value = {
    paymentMethod,
    isDeductBasePrice: c?.isDeductBasePrice ?? 1,
    basePriceRate: c?.basePriceRate ?? 100,
    isCommission: c?.isCommission ?? (paymentMethod === 2 ? 1 : 0),
    commissionRate: c?.commissionRate ?? (paymentMethod === 2 ? 100 : 0),
    isDeductPaymentFee: c?.isDeductPaymentFee ?? (paymentMethod === 2 ? 1 : 0),
    paymentChannelFees: c?.paymentChannelFees || [],
    remark: c?.remark ?? '',
  }
  defaultDialogVisible.value = true
}
// antdv a-switch 的 @change 先于 v-model 的 update:checked 触发，
// 此时 form.isCommission 仍是旧值，需用回调参数 checked（新值）判断
function onCommissionToggle(form, checked) {
  const isOn = typeof checked === 'boolean' ? (checked ? 1 : 0) : form.isCommission
  if (isOn === 1 && (!form.commissionRate || form.commissionRate === 0)) {
    form.commissionRate = 100
  }
}

function resetDefaultForm() {
  defaultForm.value = { paymentMethod: 1, isDeductBasePrice: 1, basePriceRate: 100, isCommission: 0, commissionRate: 0, isDeductPaymentFee: 0, paymentChannelFees: [], remark: '' }
}
async function saveDefaultConfig() {
  defaultSaving.value = true
  try {
    const res = await saveCompanyBusinessConfig({ companyId: props.companyData.companyId, ...defaultForm.value })
    if (res.code === 0) {
      message.success('配置已更新')
      defaultDialogVisible.value = false
      loadBusinessConfig()
    }
  } finally { defaultSaving.value = false }
}

// ===== 赠送套餐配置弹窗 =====
const giftDialogVisible = ref(false)
const giftSaving = ref(false)
const giftForm = ref({ isDeductBasePrice: 1, basePriceRate: 100 })

function openGiftDialog() {
  const c = giftConfig.value
  giftForm.value = {
    isDeductBasePrice: c?.isDeductBasePrice ?? 1,
    basePriceRate: c?.basePriceRate ?? 100,
  }
  giftDialogVisible.value = true
}
function resetGiftForm() {
  giftForm.value = { isDeductBasePrice: 1, basePriceRate: 100 }
}
async function saveGiftConfig() {
  giftSaving.value = true
  try {
    const res = await saveCompanyBusinessConfigGift({ companyId: props.companyData.companyId, ...giftForm.value })
    if (res.code === 0) {
      message.success('赠送套餐配置已更新')
      giftDialogVisible.value = false
      loadBusinessConfig()
    } else { message.error(res.msg || '保存失败') }
  } finally { giftSaving.value = false }
}

// ===== App配置弹窗 =====
const appDialogVisible = ref(false)
const appSaving = ref(false)
const isEditingApp = ref(false)
const appForm = ref({ id: undefined, appCode: '', paymentMethod: 1, isDeductBasePrice: 1, basePriceRate: 100, isCommission: 0, commissionRate: 0, isDeductPaymentFee: 0, paymentChannelFees: [] })
const appDialogTitle = computed(() => isEditingApp.value ? `编辑App商务配置 - ${props.companyData.name}` : `App商务配置 - ${props.companyData.name}`)
const availableApps = ref([])

// 由数据派生 select options（skill 推荐 :options 写法）
const availableAppOptions = computed(() => availableApps.value.map(app => ({
  value: app.appCode,
  label: app.appName,
  disabled: app.configured,
})))

// 自定义下拉选项渲染（skill optionRender 写法：prop 形式收到 { option, info }，真实选项在 option.value/data）
function availableAppOptionRender({ option }) {
  const app = availableApps.value.find(a => a.appCode === option.value)
  if (!app) return null
  return h('div', { class: 'biz-app-option' }, [
    h('span', null, app.appName),
    app.configured ? h(Tag, { class: 'ml-8' }, () => '已配置') : null,
  ])
}

function openAppDialog(paymentMethod) {
  isEditingApp.value = false
  appForm.value = { id: undefined, appCode: '', paymentMethod, isDeductBasePrice: 1, basePriceRate: 100, isCommission: 0, commissionRate: 100, isDeductPaymentFee: paymentMethod === 2 ? 1 : 0, paymentChannelFees: [] }
  loadAvailableApps(paymentMethod)
  appDialogVisible.value = true
}
function editAppConfig(row) {
  isEditingApp.value = true
  appForm.value = { id: row.id, appCode: row.appCode, paymentMethod: row.paymentMethod, isDeductBasePrice: row.isDeductBasePrice, basePriceRate: row.basePriceRate, isCommission: row.isCommission, commissionRate: row.commissionRate, isDeductPaymentFee: row.isDeductPaymentFee, paymentChannelFees: row.paymentChannelFees || [] }
  appDialogVisible.value = true
}
function resetAppForm() {
  appForm.value = { id: undefined, appCode: '', paymentMethod: 1, isDeductBasePrice: 1, basePriceRate: 100, isCommission: 0, commissionRate: 100, isDeductPaymentFee: 0, paymentChannelFees: [] }
}

// ===== 支付方式手续费弹窗 =====
const feeDialogVisible = ref(false)
const feeDialogFees = ref([])
const feeDialogContext = ref({ target: 'default' })

function openFeeDialog(target) {
  const form = target === 'default' ? defaultForm.value : appForm.value
  if (target === 'app' && !form.appCode) {
    message.warning('请先选择App')
    return
  }
  feeDialogContext.value = { target }
  feeDialogFees.value = form.paymentChannelFees || []
  feeDialogVisible.value = true
}

function handleFeeConfirm(fees) {
  if (feeDialogContext.value.target === 'default') {
    defaultForm.value.paymentChannelFees = fees
  } else {
    appForm.value.paymentChannelFees = fees
  }
}


async function loadAvailableApps(paymentMethod) {
  try {
    const res = await getAppListAPI(props.companyData.companyId)
    if (res.code === 0 && res.data) {
      const configuredIds = new Set(
        (paymentMethod === 1 ? selfPayApps.value : platformApps.value).map(a => a.appCode)
      )
      availableApps.value = (res.data.list || res.data || [])
        .filter(app => app.paymentMethod === paymentMethod)
        .map(app => ({
          appCode: app.appCode,
          appName: app.appName,
          configured: configuredIds.has(app.appCode),
        }))
    }
  } catch {
    availableApps.value = []
  }
}
async function saveAppConfig() {
  if (!appForm.value.appCode) { message.warning('请选择App'); return }
  appSaving.value = true
  try {
    const res = await saveCompanyBusinessConfigApp({ companyId: props.companyData.companyId, ...appForm.value })
    if (res.code === 0) {
      message.success(isEditingApp.value ? 'App配置已更新' : 'App底价扣除配置已添加')
      appDialogVisible.value = false
      loadBusinessConfig()
    } else { message.error(res.msg || '保存失败') }
  } finally { appSaving.value = false }
}

// ===== 删除确认 =====
const deleteDialogVisible = ref(false)
const deleteSaving = ref(false)
const deleteTarget = ref(null)
const deleteFallbackDefault = computed(() =>
  deleteTarget.value?.paymentMethod === 2 ? platformDefault.value : selfPayDefault.value
)

function confirmDeleteApp(row) { deleteTarget.value = row; deleteDialogVisible.value = true }
async function doDeleteApp() {
  deleteSaving.value = true
  try {
    const res = await deleteCompanyBusinessConfigApp({ id: deleteTarget.value.id })
    if (res.code === 0) {
      message.success('已删除，该App将使用企业默认配置')
      deleteDialogVisible.value = false
      loadBusinessConfig()
    }
  } finally { deleteSaving.value = false }
}
</script>

<style scoped>
/* ===== Section ===== */
.biz-section {
  padding: 20px 0;
  border-bottom: 1px solid #ebeef5;
}

.biz-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.biz-section__header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}

.biz-section__title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  letter-spacing: 0.02em;
}

.biz-section__tip {
  color: #b0b3bb;
  font-size: 12px;
  margin-top: 8px;
}

/* ===== KV (License折扣) ===== */
.biz-kv {
  display: flex;
  align-items: center;
  padding: 4px 0;
}

.biz-kv__label {
  color: #909399;
  font-size: 14px;
  min-width: 90px;
}

.biz-kv__value {
  color: #303133;
  font-size: 14px;
}

/* ===== 设备流量商务（v27 UI 稿：整块浅灰卡片 + 标签在上/数值在下的横向栅格） =====
   本区块样式独立于其余区块（后者沿用 .biz-section/.biz-card），故全部用 traffic- 前缀，
   避免改动 .biz-card/.biz-kv 影响到 License折扣 / 私有化部署商务 / 企业自收款 / 平台代收款。 */
.traffic-card {
  background: #f7f8fa;
  border-radius: 10px;
  padding: 24px 28px 26px;
}

.traffic-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  /* 与 a-button 默认高度（32px）对齐，使栅格起点与「无按钮时」保持一致 */
  min-height: 32px;
}

.traffic-card__title {
  font-size: 17px;
  font-weight: 600;
  color: #1f2329;
  line-height: 24px;
}

/* 栅格：前 4 列按内容定宽、末列（国家精细价，Tag 数量不定）吃掉剩余宽度并可换行 */
.traffic-grid {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  column-gap: 96px;
  row-gap: 16px;
  /* 14 + 表头行 32 = 46，与「标题 24 + 间距 22」的原始视觉节奏一致 */
  margin-top: 14px;
}

.traffic-grid__item {
  flex: 0 0 auto;
  min-width: 0;
}

.traffic-grid__item--wide {
  flex: 1 1 auto;
  min-width: 240px;
}

.traffic-grid__label {
  font-size: 15px;
  color: #8c8c8c;
  line-height: 22px;
}

.traffic-grid__value {
  margin-top: 6px;
  font-size: 15px;
  color: #1f2329;
  line-height: 30px;
  min-height: 30px;
}

/* 数值行：数字与「¥」「$」「/G」按基线对齐 */
.traffic-grid__value--stat {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.traffic-stat__num {
  font-size: 22px;
  font-weight: 600;
  color: #1677ff;
  line-height: 30px;
}

.traffic-stat__unit {
  font-size: 14px;
  color: #8c8c8c;
}

.traffic-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 3px 0;
}

/* Tag 用自绘 span 而非 a-tag：UI 稿是「浅底 + 同色系文字 + 4px 圆角」，
   a-tag color="blue" 为实心蓝底白字，且 a-tag 无 size 属性（字号只能靠 class）。 */
.traffic-tag {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 4px;
  background: #eef1f6;
  color: #4e5969;
  font-size: 14px;
  line-height: 22px;
}

.traffic-tag--rule {
  background: #e8f1ff;
  color: #1677ff;
}

.traffic-muted {
  color: #bfbfbf;
}

/* ===== Card ===== */
.biz-card {
  background: #f7f8fa;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 16px;
}

.biz-card__row {
  display: flex;
  align-items: center;
  padding: 4px 0;
  line-height: 28px;
}

.biz-card__row+.biz-card__row {
  margin-top: 2px;
}

.biz-card__label {
  color: #909399;
  font-size: 14px;
  min-width: 100px;
  flex-shrink: 0;
}

.biz-card__value {
  color: #303133;
  font-size: 14px;
  font-weight: 500;
}

.biz-card__value--accent {
  color: #409eff;
  font-weight: 600;
}

.biz-card__value--muted {
  color: #c0c4cc;
  font-weight: 400;
}

.biz-card__hint {
  color: #b0b3bb;
  font-size: 12px;
  margin-left: 10px;
}

.biz-card__footer {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed #e4e7ed;
  color: #b0b3bb;
  font-size: 12px;
}

/* ===== Status ===== */
.biz-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
}

.biz-status--sm {
  font-size: 13px;
  gap: 4px;
}

.biz-status__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.biz-status--sm .biz-status__dot {
  width: 7px;
  height: 7px;
}

.biz-status.is-on {
  color: #67c23a;
}

.biz-status.is-on .biz-status__dot {
  background: #67c23a;
  box-shadow: 0 0 0 2px rgba(103, 194, 58, 0.2);
}

.biz-status.is-off {
  color: #c0c4cc;
}

.biz-status.is-off .biz-status__dot {
  background: #c0c4cc;
}

/* ===== Sub-table ===== */
.biz-sub {
  margin-top: 8px;
}

.biz-sub__header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 10px;
}

.biz-sub__title {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
}

.biz-sub__tip {
  color: #b0b3bb;
  font-size: 12px;
  margin-top: 10px;
  line-height: 20px;
}

.biz-table :deep(.ant-table-thead > tr > th) {
  background: #fafafa;
  color: #606266;
  font-weight: 500;
}

.biz-table__accent {
  color: #409eff;
  font-weight: 600;
}

.biz-table__muted {
  color: #c0c4cc;
}

/* ===== Dialog ===== */
.biz-dialog :deep(.ant-modal-header) {
  padding: 24px 24px 0;
}

.biz-dialog :deep(.ant-modal-body) {
  padding: 16px 24px 24px;
}

.biz-dialog :deep(.ant-modal-footer) {
  padding: 0 24px 20px;
}

.biz-dialog__subtitle {
  font-size: 13px;
  color: #909399;
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebeef5;
}

.biz-dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* ===== Form Items ===== */
.biz-dialog-form .ant-form-item {
  margin-bottom: 18px;
  display: block;
}

.biz-dialog-form .ant-form-item-label {
  color: #606266;
  font-weight: 500;
  font-size: 13px;
  line-height: 1.5;
  padding-bottom: 6px;
  text-align: left;
}

.biz-form-hint {
  color: #b0b3bb;
  font-size: 12px;
  margin-top: 8px;
  line-height: 1.7;
}

.biz-form-hint p {
  margin: 0;
}

.biz-form-hint p+p {
  margin-top: 2px;
}

.biz-form-hint__em {
  color: #e6a23c;
}

.unit {
  color: #909399;
  font-size: 14px;
}

.biz-rate-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

.biz-rate-unit {
  color: #909399;
  font-size: 14px;
}

/* ===== App Option ===== */
.biz-app-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

/* ===== Delete confirm ===== */
.biz-delete-confirm__title {
  font-size: 14px;
  color: #303133;
  margin-bottom: 8px;
}

.biz-delete-confirm__desc {
  font-size: 12px;
  color: #909399;
}

.fee-tooltip-text {
  white-space: pre-line;
  line-height: 20px;
}
</style>
