<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-button type="primary" plain @click="showAdd">+ 新增模板</el-button>
    </el-card>

    <el-table :data="list" v-loading="loading" stripe>
      <el-table-column prop="taskName" label="任务名称" min-width="180" />
      <el-table-column prop="category" label="分类" width="100">
        <template #default="{ row }">{{ categoryMap[row.category] }}</template>
      </el-table-column>
      <el-table-column label="倒计时" width="120">
        <template #default="{ row }">T-{{ row.daysBeforeWedding }} 天</template>
      </el-table-column>
      <el-table-column prop="assigneeRole" label="指派人" width="100" />
      <el-table-column label="状态" width="80">
        <template #default="{ row }">
          <el-tag :type="row.isActive ? 'success' : 'info'" size="small">{{ row.isActive ? '启用' : '禁用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="150">
        <template #default="{ row }">
          <el-button size="small" @click="showEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑模板' : '新增模板'" width="500px">
      <el-form :model="form" label-width="120px">
        <el-form-item label="任务名称"><el-input v-model="form.taskName" /></el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category" style="width:100%;">
            <el-option v-for="(l,k) in categoryMap" :key="k" :label="l" :value="k" />
          </el-select>
        </el-form-item>
        <el-form-item label="婚期前天数"><el-input-number v-model="form.daysBeforeWedding" :min="0" style="width:100%;" /></el-form-item>
        <el-form-item label="指派人角色"><el-input v-model="form.assigneeRole" placeholder="SALES/PLANNER" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="form.sortOrder" :min="0" style="width:100%;" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getTaskTemplates, addTaskTemplate, updateTaskTemplate, deleteTaskTemplate } from '@/utils/api'
import { ElMessage } from 'element-plus'

const list = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const editId = ref(null)
const form = ref({ taskName: '', category: 'OTHER', daysBeforeWedding: 30, assigneeRole: 'PLANNER', sortOrder: 0 })
const categoryMap = { DRESS: '婚纱', GUEST: '宾客', DECOR: '布置', REHEARSAL: '彩排', OTHER: '其他' }

async function fetchData() {
  loading.value = true
  try {
    const res = await getTaskTemplates()
    list.value = res.data || []
  } catch (e) { list.value = [] } finally { loading.value = false }
}
function showAdd() { isEdit.value = false; editId.value = null; Object.assign(form.value, { taskName: '', category: 'OTHER', daysBeforeWedding: 30, assigneeRole: 'PLANNER', sortOrder: 0 }); dialogVisible.value = true }
function showEdit(row) { isEdit.value = true; editId.value = row.id; Object.assign(form.value, row); dialogVisible.value = true }

async function handleSave() {
  saving.value = true
  try {
    if (isEdit.value) { await updateTaskTemplate(editId.value, form.value); ElMessage.success('编辑成功') }
    else { await addTaskTemplate(form.value); ElMessage.success('新增成功') }
    dialogVisible.value = false; fetchData()
  } catch (e) { /* */ } finally { saving.value = false }
}

async function handleDelete(row) {
  try {
    await deleteTaskTemplate(row.id)
    ElMessage.success('删除成功'); fetchData()
  } catch (e) { /* */ }
}

onMounted(fetchData)
</script>
