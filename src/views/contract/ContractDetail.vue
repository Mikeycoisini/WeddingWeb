<template>
  <div v-loading="loading">
    <el-card shadow="hover">
      <template #header>
        <b>📋 合同详情</b>
        <el-button size="small" style="float:right;" @click="$router.push('/contract')">返回列表</el-button>
      </template>

      <el-descriptions :column="3" border>
        <el-descriptions-item label="合同编号">{{ detail.contract?.contractNo }}</el-descriptions-item>
        <el-descriptions-item label="客户">{{ detail.customerName }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusMap[detail.contract?.status]" size="small">{{ detail.contract?.status }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="婚期">{{ detail.contract?.weddingDate }}</el-descriptions-item>
        <el-descriptions-item label="场地">{{ detail.contract?.venue }}</el-descriptions-item>
        <el-descriptions-item label="总金额">{{ detail.contract?.totalAmount ? (detail.contract.totalAmount / 100).toLocaleString() : 0 }} 元</el-descriptions-item>
      </el-descriptions>

      <!-- 状态变更按钮 -->
      <div style="margin-top:12px;display:flex;gap:8px;">
        <el-button v-if="detail.contract?.status === 'PENDING'" type="success" @click="changeStatus('SIGNED')">✅ 签合同</el-button>
        <el-button v-if="detail.contract?.status === 'SIGNED'" type="warning" @click="changeStatus('IN_PROGRESS')">开始筹备</el-button>
        <el-button v-if="detail.contract?.status === 'IN_PROGRESS'" type="primary" @click="changeStatus('COMPLETED')">完成</el-button>
        <el-button v-if="['PENDING','SIGNED','IN_PROGRESS'].includes(detail.contract?.status)" type="danger" @click="changeStatus('CANCELLED')">取消合同</el-button>
      </div>
    </el-card>

    <!-- 收款进度 -->
    <el-card shadow="hover" style="margin-top:16px;">
      <template #header><b>💰 收款进度</b></template>
      <div v-if="!detail.payments || detail.payments.length === 0" style="text-align:center;padding:20px;color:#999;">
        暂未设置收款计划（签合同后自动生成）
      </div>
      <div v-else class="payment-progress">
        <div v-for="p in detail.payments" :key="p.id" class="payment-stage" :class="(p.status||'').toLowerCase()">
          <div class="stage-label">{{ stageMap[p.stage] }}</div>
          <div class="stage-amount">
            应收：<b>{{ ((p.expectedAmount||0) / 100).toLocaleString() }} 元</b>
          </div>
          <div class="stage-paid">
            实收：<b>{{ ((p.paidAmount||0) / 100).toLocaleString() }} 元</b>
          </div>
          <el-progress :percentage="(p.expectedAmount||0) > 0 ? Math.round((p.paidAmount||0) / p.expectedAmount * 100) : 0" :status="p.status === 'PAID' ? 'success' : ''" />
          <el-button v-if="p.status !== 'PAID'" size="small" type="primary" style="margin-top:8px;" @click="showRegister(p)">登记收款</el-button>
          <el-tag v-else size="small" type="success" style="margin-top:8px;">已收齐</el-tag>
        </div>
      </div>
      <div style="margin-top:16px;text-align:right;font-size:16px;">
        已付：<b style="color:#67C23A;">{{ ((detail.paidAmount||0) / 100).toLocaleString() }} 元</b>
        <span style="margin:0 12px;color:#ccc;">|</span>
        未付：<b style="color:#F56C6C;">{{ ((detail.unpaidAmount||0) / 100).toLocaleString() }} 元</b>
      </div>
    </el-card>

    <!-- 登记收款弹窗 -->
    <el-dialog v-model="registerVisible" title="登记收款" width="400px">
      <el-form :model="registerForm" label-width="100px">
        <el-form-item label="实收金额(元)">
          <el-input-number v-model="registerForm.paidAmount" :min="0" style="width:100%;" />
        </el-form-item>
        <el-form-item label="收款日期">
          <el-date-picker v-model="registerForm.paidDate" type="date" style="width:100%;" />
        </el-form-item>
        <el-form-item label="支付方式">
          <el-select v-model="registerForm.paymentMethod" style="width:100%;">
            <el-option label="现金" value="CASH" />
            <el-option label="转账" value="TRANSFER" />
            <el-option label="扫码" value="SCAN" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="registerVisible = false">取消</el-button>
        <el-button type="primary" @click="handleRegister">确认收款</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getContractDetail, updateContractStatus, registerPayment } from '@/utils/api'
import { ElMessage } from 'element-plus'

const route = useRoute()
const loading = ref(false)
const detail = ref({ contract: {}, payments: [], paidAmount: 0, unpaidAmount: 0 })
const registerVisible = ref(false)
const currentPayment = ref(null)
const registerForm = ref({ paidAmount: 0, paidDate: new Date(), paymentMethod: 'TRANSFER' })

const statusMap = { PENDING: 'info', SIGNED: 'success', IN_PROGRESS: 'warning', COMPLETED: '', CANCELLED: 'danger' }
const stageMap = { DEPOSIT: '💰 定金 30%', MIDDLE: '💳 中期款 40%', FINAL: '🎯 尾款 30%' }

async function changeStatus(status) {
  try {
    await updateContractStatus(route.params.id, { status })
    ElMessage.success('状态已变更')
    fetchDetail()
  } catch (e) { /* */ }
}

function showRegister(p) {
  currentPayment.value = p
  registerForm.value = { paidAmount: Math.floor((p.expectedAmount - (p.paidAmount || 0)) / 100), paidDate: new Date(), paymentMethod: 'TRANSFER' }
  registerVisible.value = true
}

async function handleRegister() {
  try {
    await registerPayment(currentPayment.value.id, {
      paidAmount: registerForm.value.paidAmount * 100,
      paidDate: registerForm.value.paidDate.toISOString().split('T')[0],
      paymentMethod: registerForm.value.paymentMethod,
    })
    ElMessage.success('收款登记成功')
    registerVisible.value = false
    fetchDetail()
  } catch (e) { /* */ }
}

async function fetchDetail() {
  try {
    const res = await getContractDetail(route.params.id)
    detail.value = res.data || {}
  } catch (e) { /* */ }
}

onMounted(async () => {
  loading.value = true
  await fetchDetail()
  loading.value = false
})
</script>

<style scoped>
.payment-progress { display: flex; gap: 24px; }
.payment-stage { flex: 1; background: #fafafa; border-radius: 8px; padding: 16px; border: 1px solid #eee; }
.payment-stage.paid { background: #f0f9eb; border-color: #e1f3d8; }
.stage-label { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
.stage-amount { font-size: 13px; color: #666; }
.stage-paid { font-size: 15px; margin: 4px 0 8px; }
</style>
