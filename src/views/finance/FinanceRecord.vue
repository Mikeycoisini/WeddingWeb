<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-form :inline="true">
        <el-form-item label="类型">
          <el-select v-model="query.type" placeholder="全部" clearable @change="search" style="width:120px;">
            <el-option label="收入" value="INCOME" />
            <el-option label="支出" value="EXPENSE" />
          </el-select>
        </el-form-item>
        <el-form-item label="日期范围">
          <el-date-picker v-model="dateRange" type="daterange" range-separator="至" start-placeholder="开始" end-placeholder="结束" @change="search" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button type="primary" plain @click="showAdd">+ 登记收支</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-table :data="list" v-loading="loading" stripe>
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          <el-tag :type="row.type === 'INCOME' ? 'success' : 'danger'" size="small">{{ row.type === 'INCOME' ? '收入' : '支出' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="category" label="类别" width="120" />
      <el-table-column label="金额" width="140">
        <template #default="{ row }"><b>{{ (row.amount / 100).toLocaleString() }} 元</b></template>
      </el-table-column>
      <el-table-column prop="payeeOrPayer" label="对方名称" width="150" />
      <el-table-column prop="paymentMethod" label="支付方式" width="100" />
      <el-table-column prop="transactionDate" label="交易日期" width="120" />
      <el-table-column prop="remark" label="备注" min-width="160" />
    </el-table>
    <el-pagination v-if="total > query.pageSize" v-model:current-page="query.page" v-model:page-size="query.pageSize" :total="total" layout="prev, pager, next" @change="fetchData" style="margin-top:16px;" />

    <el-dialog v-model="addVisible" title="登记收支" width="450px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="类型">
          <el-radio-group v-model="form.type">
            <el-radio label="INCOME">收入</el-radio>
            <el-radio label="EXPENSE">支出</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="类别"><el-input v-model="form.category" /></el-form-item>
        <el-form-item label="金额(元)"><el-input-number v-model="form.amount" :min="0" style="width:100%;" /></el-form-item>
        <el-form-item label="对方名称"><el-input v-model="form.payeeOrPayer" /></el-form-item>
        <el-form-item label="交易日期"><el-date-picker v-model="form.transactionDate" type="date" style="width:100%;" /></el-form-item>
        <el-form-item label="支付方式">
          <el-select v-model="form.paymentMethod" style="width:100%;">
            <el-option label="现金" value="CASH" /><el-option label="转账" value="TRANSFER" /><el-option label="扫码" value="SCAN" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleAdd">登记</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { getFinancePage, addFinanceRecord } from '@/utils/api'
import { ElMessage } from 'element-plus'

const list = ref([])
const total = ref(0)
const loading = ref(false)
const addVisible = ref(false)
const saving = ref(false)
const dateRange = ref(null)
const query = reactive({ page: 1, pageSize: 10, type: '' })
const form = reactive({ type: 'INCOME', category: '', amount: 0, payeeOrPayer: '', transactionDate: new Date(), paymentMethod: 'TRANSFER', remark: '' })

async function fetchData() {
  loading.value = true
  const params = { ...query }
  if (dateRange.value) { params.startDate = dateRange.value[0].toISOString().split('T')[0]; params.endDate = dateRange.value[1].toISOString().split('T')[0] }
  try {
    const res = await getFinancePage(params)
    list.value = res.data?.records || []
    total.value = res.data?.total || 0
  } catch (e) { list.value = [] } finally { loading.value = false }
}
function search() { query.page = 1; fetchData() }
function showAdd() { addVisible.value = true; Object.assign(form, { type: 'INCOME', category: '', amount: 0, payeeOrPayer: '', transactionDate: new Date(), paymentMethod: 'TRANSFER', remark: '' }) }
async function handleAdd() {
  saving.value = true
  try {
    await addFinanceRecord({ ...form, amount: form.amount * 100, transactionDate: form.transactionDate.toISOString().split('T')[0] })
    ElMessage.success('登记成功'); addVisible.value = false; fetchData()
  } catch (e) { /* */ } finally { saving.value = false }
}
onMounted(fetchData)
</script>
