<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-form :inline="true">
        <el-form-item label="年份">
          <el-select v-model="year" style="width:120px;" @change="fetchData">
            <el-option v-for="y in years" :key="y" :label="y" :value="y" />
          </el-select>
        </el-form-item>
        <el-form-item label="月份">
          <el-select v-model="month" style="width:100px;" @change="fetchData">
            <el-option v-for="m in 12" :key="m" :label="m + '月'" :value="m" />
          </el-select>
        </el-form-item>
      </el-form>
    </el-card>

    <el-row :gutter="16" style="margin-bottom:16px;">
      <el-col :span="8" v-for="s in stats" :key="s.label">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-value" :style="{ color: s.color }">{{ (s.value / 100).toLocaleString() }} 元</div>
            <div class="stat-label">{{ s.label }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="hover">
      <template #header><b>📋 明细</b></template>
      <el-table :data="report.details" v-loading="loading" stripe empty-text="暂无数据">
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag :type="row.type === 'INCOME' ? 'success' : 'danger'" size="small">{{ row.type === 'INCOME' ? '收入' : '支出' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="category" label="类别" width="120" />
        <el-table-column label="金额" width="140">
          <template #default="{ row }">{{ (row.amount / 100).toLocaleString() }} 元</template>
        </el-table-column>
        <el-table-column prop="payeeOrPayer" label="对方" width="150" />
        <el-table-column prop="remark" label="备注" min-width="200" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { getMonthlyReport } from '@/utils/api'

const now = new Date()
const year = ref(now.getFullYear())
const month = ref(now.getMonth() + 1)
const loading = ref(false)
const report = ref({ totalIncome: 0, totalExpense: 0, grossProfit: 0, details: [] })
const years = computed(() => { const y = []; for (let i = year.value - 2; i <= year.value + 1; i++) y.push(i); return y })

const stats = computed(() => [
  { label: '总收入', value: report.value.totalIncome, color: '#67C23A' },
  { label: '总支出', value: report.value.totalExpense, color: '#F56C6C' },
  { label: '毛利', value: report.value.grossProfit, color: report.value.grossProfit >= 0 ? '#409EFF' : '#F56C6C' },
])

async function fetchData() {
  loading.value = true
  try {
    const res = await getMonthlyReport({ year: year.value, month: month.value })
    report.value = res.data || {}
  } catch (e) { report.value = { totalIncome: 0, totalExpense: 0, grossProfit: 0, details: [] } } finally { loading.value = false }
}
onMounted(fetchData)
</script>

<style scoped>
.stat-card { text-align: center; padding: 12px 0; }
.stat-value { font-size: 28px; font-weight: 700; }
.stat-label { font-size: 14px; color: #999; margin-top: 4px; }
</style>
