<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="16" style="margin-bottom: 16px;">
      <el-col :span="6" v-for="card in statCards" :key="card.label">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value">{{ card.value }}</div>
            <div class="stat-label">{{ card.label }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <!-- 近期婚礼（所有角色） -->
      <el-col :span="24">
        <el-card shadow="hover">
          <template #header><b>💒 近期婚礼（30天内）</b></template>
          <el-table :data="weddings" v-loading="loading" empty-text="暂无近期婚礼" stripe size="small">
            <el-table-column prop="customerName" label="客户" width="120" />
            <el-table-column prop="weddingDate" label="婚期" width="120" />
            <el-table-column prop="customerStatus" label="客户状态" width="100">
              <template #default="{ row }">
                <el-tag :type="statusMap[row.contractStatus]" size="small">{{ contractStatusLabel(row.contractStatus) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="contractNo" label="合同编号" />
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useUserStore } from '@/stores/user'
import { getDashboardSummary, getUpcomingWeddings } from '@/utils/api'

const userStore = useUserStore()
const loading = ref(false)
const summary = ref({})
const weddings = ref([])

const statusMap = { PENDING: 'info', SIGNED: 'success', IN_PROGRESS: 'warning', COMPLETED: '', CANCELLED: 'danger' }
const contractStatusLabel = (s) => ({ PENDING: '待签', SIGNED: '已签', IN_PROGRESS: '履行中', COMPLETED: '已完成', CANCELLED: '已取消' }[s] || s)

const statCards = computed(() => {
  const s = summary.value
  switch (userStore.role) {
    case 'ADMIN':
      return [
        { label: '客户总数', value: s.totalCustomers ?? '-' },
        { label: '签约合同', value: s.signedContracts ?? '-' },
        { label: '总营收', value: (s.totalRevenue ?? 0) > 0 ? ((s.totalRevenue / 100).toLocaleString() + ' 元') : '-' },
        { label: '待办任务', value: s.pendingTasks ?? '-' },
      ]
    case 'PLANNER':
      return [
        { label: '待办任务', value: s.pendingTasks ?? '-' },
        { label: '近期婚礼', value: s.upcomingWeddings ?? '-' },
        { label: '活跃服务商', value: s.activeProviders ?? '-' },
        { label: '客户总数', value: s.totalCustomers ?? '-' },
      ]
    case 'FINANCE':
      return [
        { label: '签约合同', value: s.signedContracts ?? '-' },
        { label: '总营收', value: (s.totalRevenue ?? 0) > 0 ? ((s.totalRevenue / 100).toLocaleString() + ' 元') : '-' },
        { label: '近期婚礼', value: s.upcomingWeddings ?? '-' },
        { label: '客户总数', value: s.totalCustomers ?? '-' },
      ]
    default: // SALES
      return [
        { label: '客户总数', value: s.totalCustomers ?? '-' },
        { label: '签约合同', value: s.signedContracts ?? '-' },
        { label: '总营收', value: (s.totalRevenue ?? 0) > 0 ? ((s.totalRevenue / 100).toLocaleString() + ' 元') : '-' },
        { label: '近期婚礼', value: s.upcomingWeddings ?? '-' },
      ]
  }
})

onMounted(async () => {
  loading.value = true
  try {
    const sum = await getDashboardSummary()
    summary.value = sum.data || {}
    const w = await getUpcomingWeddings()
    weddings.value = w.data || []
  } catch (e) { /* 404友好空数据 */ } finally { loading.value = false }
})
</script>

<style scoped>
.stat-card { text-align: center; padding: 8px 0; }
.stat-value { font-size: 32px; font-weight: 700; color: var(--wedding-primary-dark); }
.stat-label { font-size: 14px; color: #999; margin-top: 4px; }
</style>
