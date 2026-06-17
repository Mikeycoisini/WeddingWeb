<template>
  <div>
    <!-- 搜索栏 -->
    <el-card shadow="hover" style="margin-bottom: 16px;">
      <el-form :inline="true" :model="query">
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="姓名/手机号" clearable @change="search" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable @change="search" style="width:140px;">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">查询</el-button>
          <el-button @click="resetQuery">重置</el-button>
          <el-button type="primary" plain @click="showAdd">+ 新增客户</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 表格 -->
    <el-card shadow="hover">
      <el-table :data="list" v-loading="loading" stripe @row-click="goDetail" style="cursor:pointer;">
        <el-table-column prop="name" label="姓名" width="120" />
        <el-table-column prop="phone" label="手机号" width="140" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="statusType(row.status)" size="small">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="weddingDate" label="婚期" width="120" />
        <el-table-column prop="budgetMin" label="预算(元)" width="140">
          <template #default="{ row }">
            {{ row.budgetMin && row.budgetMax ? `${(row.budgetMin/100).toLocaleString()} - ${(row.budgetMax/100).toLocaleString()}` : '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="stylePreference" label="风格偏好" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click.stop="showEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click.stop="handleDelete(row)" v-if="userStore.role === 'ADMIN'">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        style="margin-top:16px;justify-content:flex-end;"
        @change="fetchData"
      />
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑客户' : '新增客户'" width="600px">
      <el-form :model="form" ref="formRef" :rules="formRules" label-width="100px">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="姓名" prop="name"><el-input v-model="form.name" maxlength="50" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="手机号" prop="phone"><el-input v-model="form.phone" maxlength="11" placeholder="11位手机号" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="预算下限(元)"><el-input-number v-model="form.budgetMin" :min="0" :step="1000" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预算上限(元)"><el-input-number v-model="form.budgetMax" :min="0" :step="1000" style="width:100%" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="婚期"><el-date-picker v-model="form.weddingDate" type="date" style="width:100%" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="预计宾客"><el-input-number v-model="form.guestCount" :min="0" style="width:100%" /></el-form-item></el-col>
        </el-row>
        <el-form-item label="风格偏好"><el-input v-model="form.stylePreference" placeholder="中式/西式/户外" /></el-form-item>
        <el-form-item label="来源">
          <el-select v-model="form.source" style="width:100%">
            <el-option label="转介绍" value="REFERRAL" />
            <el-option label="线上" value="ONLINE" />
            <el-option label="到店" value="WALK_IN" />
            <el-option label="其他" value="OTHER" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注"><el-input v-model="form.remark" type="textarea" :rows="2" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getCustomerPage, addCustomer, updateCustomer, deleteCustomer, updateCustomerStatus } from '@/utils/api'
import { ElMessage, ElMessageBox } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const list = ref([])
const total = ref(0)
const loading = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const saving = ref(false)
const editId = ref(null)
const formRef = ref(null)

const query = reactive({ page: 1, pageSize: 10, keyword: '', status: '' })
const form = reactive({ name: '', phone: '', budgetMin: null, budgetMax: null, weddingDate: null, guestCount: null, stylePreference: '', source: '', remark: '' })
const formRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确（11位，1开头）', trigger: 'blur' },
  ],
}
const statusOptions = [
  { label: '潜在客户', value: 'POTENTIAL' }, { label: '已联系', value: 'CONTACTED' },
  { label: '已到店', value: 'VISITED' }, { label: '已签单', value: 'SIGNED' },
  { label: '筹备中', value: 'IN_PROGRESS' }, { label: '已完成', value: 'COMPLETED' },
  { label: '已流失', value: 'LOST' },
]
const statusMap = { POTENTIAL: 'info', CONTACTED: 'warning', VISITED: 'primary', SIGNED: 'success', IN_PROGRESS: 'primary', COMPLETED: 'success', LOST: 'danger' }
const statusCn = { POTENTIAL: '潜在客户', CONTACTED: '已联系', VISITED: '已到店', SIGNED: '已签单', IN_PROGRESS: '筹备中', COMPLETED: '已完成', LOST: '已流失' }
const statusType = (s) => statusMap[s] || 'info'
const statusLabel = (s) => statusCn[s] || s

async function fetchData() {
  loading.value = true
  try {
    const res = await getCustomerPage(query)
    list.value = res.data?.records || []
    total.value = res.data?.total || 0
  } catch (e) { list.value = []; total.value = 0 } finally { loading.value = false }
}

function search() { query.page = 1; fetchData() }
function resetQuery() { query.keyword = ''; query.status = ''; search() }

function showAdd() {
  isEdit.value = false; editId.value = null
  Object.assign(form, { name: '', phone: '', budgetMin: null, budgetMax: null, weddingDate: null, guestCount: null, stylePreference: '', source: '', remark: '' })
  dialogVisible.value = true
}

function showEdit(row) {
  isEdit.value = true; editId.value = row.id
  Object.assign(form, {
    name: row.name, phone: row.phone, budgetMin: row.budgetMin ? row.budgetMin / 100 : null,
    budgetMax: row.budgetMax ? row.budgetMax / 100 : null, weddingDate: row.weddingDate,
    guestCount: row.guestCount, stylePreference: row.stylePreference, source: row.source, remark: row.remark,
  })
  dialogVisible.value = true
}

async function handleSave() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) { saving.value = false; return }
  saving.value = true
  try {
    const data = {
      ...form,
      budgetMin: form.budgetMin ? form.budgetMin * 100 : null,
      budgetMax: form.budgetMax ? form.budgetMax * 100 : null,
    }
    if (isEdit.value) {
      await updateCustomer(editId.value, data)
      ElMessage.success('编辑成功')
    } else {
      await addCustomer(data)
      ElMessage.success('新增成功')
    }
    dialogVisible.value = false
    fetchData()
  } catch (e) { /* handled */ } finally { saving.value = false }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除客户「${row.name}」？`, '提示', { type: 'warning' })
    await deleteCustomer(row.id)
    ElMessage.success('删除成功')
    fetchData()
  } catch (e) { /* cancelled or handled */ }
}

function goDetail(row) { router.push(`/customer/${row.id}`) }

onMounted(fetchData)
</script>
