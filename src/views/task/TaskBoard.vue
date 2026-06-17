<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-form :inline="true">
        <el-form-item label="合同筛选">
          <el-select v-model="contractId" filterable placeholder="全部合同" clearable @change="onContractChange" style="width:260px;">
            <el-option v-for="c in contracts" :key="c.id" :label="`${c.contractNo || '--'} - ${c.customerName || '未知客户'}`" :value="c.id" />
          </el-select>
        </el-form-item>
        <span style="font-size:13px;color:#999;margin-left:8px;">共 {{ allTasksCount }} 个任务</span>
      </el-form>

      <!-- 选中合同后的信息卡 -->
      <el-card v-if="selectedContract" shadow="never" style="margin-top:8px; background:#FAFAFA;">
        <el-row :gutter="16" type="flex" align="middle">
          <el-col :span="8">
            <div style="font-size:13px;color:#999;">合同</div>
            <div style="font-weight:600;">{{ selectedContract.contractNo || '--' }}</div>
          </el-col>
          <el-col :span="6">
            <div style="font-size:13px;color:#999;">客户</div>
            <div style="font-weight:600;">{{ selectedContract.customerName || '--' }}</div>
          </el-col>
          <el-col :span="5">
            <div style="font-size:13px;color:#999;">婚期</div>
            <div style="font-weight:600;">{{ selectedContract.weddingDate || '--' }}</div>
          </el-col>
          <el-col :span="5" style="text-align:right;">
            <el-button size="small" @click="goContract">📋 查看合同</el-button>
            <el-button size="small" @click="goCustomer">👤 查看客户</el-button>
          </el-col>
        </el-row>
      </el-card>
    </el-card>

    <!-- 引导提示（无数据时） -->
    <el-alert v-if="allTasksCount === 0 && !loading" title="任务由系统自动生成" type="info" show-icon :description="guideText" style="margin-bottom:16px;" closable />

    <!-- 看板：四列 -->
    <el-row :gutter="12">
      <el-col :span="6" v-for="col in columns" :key="col.status">
        <el-card shadow="hover" class="kanban-column">
          <template #header><b>{{ col.label }}</b> <el-tag size="small" round>{{ grouped[col.status]?.length || 0 }}</el-tag></template>
          <div class="kanban-list">
            <div v-for="t in (grouped[col.status] || [])" :key="t.id" class="kanban-card" draggable @dragstart="onDragStart($event, t)" @dragover.prevent @drop="onDrop($event, col.status)">
              <div class="task-name">{{ t.taskName }}</div>
              <div class="task-meta">
                <span>📅 {{ t.deadlineDate }}</span>
                <el-tag v-if="t.status === 'OVERDUE'" type="danger" size="small">逾期</el-tag>
              </div>
              <div class="task-assign" v-if="t.assigneeRole">👤 {{ t.assigneeRole }}</div>
            </div>
            <div v-if="!grouped[col.status]?.length" class="kanban-empty">暂无任务</div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getContractPage, getContractTasks, updateTaskStatus } from '@/utils/api'
import { ElMessage } from 'element-plus'

const router = useRouter()
const contractId = ref(null)
const contracts = ref([])
const selectedContract = ref(null)
const tasks = ref([])
const dragging = ref(null)
const loading = ref(false)

const columns = [
  { status: 'PENDING', label: '📋 待办' },
  { status: 'IN_PROGRESS', label: '🔄 进行中' },
  { status: 'COMPLETED', label: '✅ 已完成' },
  { status: 'OVERDUE', label: '🔴 已逾期' },
]

const allTasksCount = computed(() => tasks.value.length)
const guideText = computed(() => {
  if (contracts.value.length === 0) return '还没有合同。请先创建合同并"签合同"，系统会自动按模板展开婚礼筹备任务。'
  return '当前筛选的合同没有任务。签合同（PENDING→SIGNED）时会自动按任务模板生成 T-60天~T-0天 的倒计时任务。'
})

const grouped = computed(() => {
  const map = {}
  for (const t of tasks.value) {
    if (!map[t.status]) map[t.status] = []
    map[t.status].push(t)
  }
  return map
})

function goContract() {
  if (selectedContract.value) {
    router.push(`/contract/${selectedContract.value.id}`)
  }
}

function goCustomer() {
  if (selectedContract.value) {
    router.push(`/customer/${selectedContract.value.customerId}`)
  }
}

function onContractChange(val) {
  if (!val) {
    selectedContract.value = null
  } else {
    selectedContract.value = contracts.value.find(c => c.id === val) || null
  }
  fetchData()
}

function onDragStart(e, task) { dragging.value = task }
async function onDrop(e, newStatus) {
  if (!dragging.value || dragging.value.status === newStatus) return
  try {
    await updateTaskStatus(dragging.value.id, { status: newStatus })
    dragging.value.status = newStatus
    ElMessage.success('状态已更新')
  } catch (e) { /* */ }
  dragging.value = null
}

/** 加载所有已签合同的任务（无筛选时）或某个合同的任务 */
async function fetchData() {
  loading.value = true
  tasks.value = []
  try {
    if (contractId.value) {
      // 查单个合同
      const res = await getContractTasks(contractId.value)
      tasks.value = res.data || []
    } else {
      // 查所有已签合同的任务
      const all = []
      for (const c of contracts.value) {
        if (c.status === 'PENDING' || c.status === 'CANCELLED') continue
        try {
          const res = await getContractTasks(c.id)
          if (res.data?.length) {
            all.push(...res.data.map(t => ({ ...t, _contract: `${c.contractNo} - ${c.customerName}` })))
          }
        } catch (_) { /* 单个合同查不到不影响其他 */ }
      }
      tasks.value = all
    }
  } catch (e) { tasks.value = [] } finally { loading.value = false }
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await getContractPage({ page: 1, pageSize: 100 })
    contracts.value = res.data?.records || []
    // 自动加载第一个已签合同的任务
    const signed = contracts.value.find(c => c.status === 'SIGNED' || c.status === 'IN_PROGRESS')
    if (signed) {
      contractId.value = signed.id
      selectedContract.value = signed
      const tRes = await getContractTasks(signed.id)
      tasks.value = tRes.data || []
    }
  } catch (e) { /* */ } finally { loading.value = false }
})
</script>

<style scoped>
.kanban-column { min-height: 400px; }
.kanban-list { min-height: 300px; }
.kanban-card {
  background: #fff; border: 1px solid #eee; border-radius: 6px;
  padding: 10px; margin-bottom: 8px; cursor: grab; transition: box-shadow 0.2s;
}
.kanban-card:hover { box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
.task-name { font-size: 14px; font-weight: 500; margin-bottom: 6px; }
.task-meta { font-size: 12px; color: #999; display: flex; justify-content: space-between; }
.task-assign { font-size: 12px; color: var(--wedding-primary-dark); margin-top: 4px; }
.kanban-empty { text-align: center; color: #ccc; padding: 20px; }
</style>
