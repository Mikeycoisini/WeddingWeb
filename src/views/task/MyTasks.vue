<template>
  <div>
    <el-card shadow="hover">
      <template #header><b>📋 我的任务</b></template>
      <el-table :data="tasks" v-loading="loading" stripe empty-text="暂无指派给你的任务">
        <el-table-column prop="taskName" label="任务" min-width="200" />
        <el-table-column prop="contractNo" label="合同编号" width="150" />
        <el-table-column prop="deadlineDate" label="截止日期" width="120" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status === 'OVERDUE' ? 'danger' : row.status === 'COMPLETED' ? 'success' : 'warning'" size="small">
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="{ row }">
            <el-button v-if="row.status !== 'COMPLETED'" size="small" type="success" @click="complete(row)">完成</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { getContractPage, getContractTasks, updateTaskStatus } from '@/utils/api'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()
const tasks = ref([])
const loading = ref(false)

async function complete(task) {
  try {
    await updateTaskStatus(task.id, { status: 'COMPLETED' })
    task.status = 'COMPLETED'
    ElMessage.success('任务已完成 🎉')
  } catch (e) { /* */ }
}

onMounted(async () => {
  loading.value = true
  try {
    // 获取所有已签合同 → 查每个合同的任务 → 筛选指派给当前角色的
    const res = await getContractPage({ page: 1, pageSize: 100 })
    const contracts = res.data?.records || []
    const allTasks = []
    for (const c of contracts) {
      if (c.status === 'PENDING' || c.status === 'CANCELLED') continue
      const tRes = await getContractTasks(c.id)
      for (const t of (tRes.data || [])) {
        if (t.assigneeRole === userStore.role) {
          allTasks.push({ ...t, contractNo: c.contractNo, customerName: c.customerName })
        }
      }
    }
    tasks.value = allTasks
  } catch (e) { tasks.value = [] } finally { loading.value = false }
})
</script>
