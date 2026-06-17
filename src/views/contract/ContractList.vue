<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-form :inline="true">
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable @change="search" style="width:140px;">
            <el-option label="待签" value="PENDING" />
            <el-option label="已签" value="SIGNED" />
            <el-option label="履行中" value="IN_PROGRESS" />
            <el-option label="已完成" value="COMPLETED" />
            <el-option label="已取消" value="CANCELLED" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="合同号/客户" clearable @change="search" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button type="primary" plain @click="showAdd" v-if="userStore.role === 'SALES' || userStore.role === 'ADMIN'">+ 新建合同</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-table :data="list" v-loading="loading" stripe @row-click="goDetail" style="cursor:pointer;">
      <el-table-column prop="contractNo" label="合同编号" width="180" />
      <el-table-column prop="customerName" label="客户" width="120" />
      <el-table-column prop="weddingDate" label="婚期" width="120" />
      <el-table-column prop="venue" label="场地" width="150" />
      <el-table-column label="总金额" width="140">
        <template #default="{ row }">{{ row.totalAmount ? (row.totalAmount / 100).toLocaleString() : 0 }} 元</template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total > query.pageSize" v-model:current-page="query.page" v-model:page-size="query.pageSize" :total="total" layout="prev, pager, next" @change="fetchData" style="margin-top:16px;" />

    <!-- 新建合同弹窗 -->
    <el-dialog v-model="addVisible" title="新建合同" width="500px">
      <el-form :model="contractForm" label-width="100px">
        <el-form-item label="客户">
          <el-select v-model="contractForm.customerId" filterable placeholder="选择客户" style="width:100%;">
            <el-option v-for="c in customerOptions" :key="c.id" :label="`${c.name} (${c.phone})`" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="方案">
          <el-select v-model="contractForm.planId" filterable placeholder="选择方案（可选）" style="width:100%;" clearable>
            <el-option v-for="p in planOptions" :key="p.plan.id" :label="p.plan.name" :value="p.plan.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="婚期"><el-date-picker v-model="contractForm.weddingDate" type="date" style="width:100%;" /></el-form-item>
        <el-form-item label="场地"><el-input v-model="contractForm.venue" /></el-form-item>
        <el-form-item label="总金额(元)" prop="totalAmount">
          <el-input-number v-model="contractForm.totalAmount" :min="1" :step="1000" :precision="0" controls-position="right" style="width:100%;" placeholder="最少1元" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleCreate">创建</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getContractPage, createContract, getCustomerPage, getPlanPage } from '@/utils/api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const list = ref([])
const total = ref(0)
const loading = ref(false)
const addVisible = ref(false)
const saving = ref(false)
const customerOptions = ref([])
const planOptions = ref([])
const query = reactive({ page: 1, pageSize: 10, status: '', keyword: '' })
const contractForm = reactive({ customerId: null, planId: null, weddingDate: null, venue: '', totalAmount: 0 })
const statusMap = { PENDING: 'info', SIGNED: 'success', IN_PROGRESS: 'warning', COMPLETED: '', CANCELLED: 'danger' }
const statusType = (s) => statusMap[s] || 'info'
const statusLabel = (s) => ({ PENDING: '待签', SIGNED: '已签', IN_PROGRESS: '履行中', COMPLETED: '已完成', CANCELLED: '已取消' }[s] || s)

async function fetchData() {
  loading.value = true
  try {
    const res = await getContractPage(query)
    list.value = res.data?.records || []
    total.value = res.data?.total || 0
  } catch (e) { list.value = [] } finally { loading.value = false }
}
function search() { query.page = 1; fetchData() }
function goDetail(row) { router.push(`/contract/${row.id}`) }

async function showAdd() {
  addVisible.value = true
  contractForm.customerId = null; contractForm.planId = null; contractForm.weddingDate = null; contractForm.venue = ''; contractForm.totalAmount = 0
  try {
    const [c, p] = await Promise.all([getCustomerPage({ page: 1, pageSize: 100 }), getPlanPage({ page: 1, pageSize: 100, isTemplate: '' })])
    customerOptions.value = c.data?.records || []
    planOptions.value = p.data?.records || []
  } catch (e) { /* */ }
}

async function handleCreate() {
  if (!contractForm.customerId) return ElMessage.warning('请选择客户')
  saving.value = true
  try {
    await createContract({ ...contractForm, totalAmount: contractForm.totalAmount * 100 })
    ElMessage.success('创建成功')
    addVisible.value = false; fetchData()
  } catch (e) { /* */ } finally { saving.value = false }
}

onMounted(fetchData)
</script>
