<template>
  <div>
    <el-card shadow="hover" style="margin-bottom:16px;">
      <el-form :inline="true">
        <el-form-item label="类型">
          <el-radio-group v-model="query.isTemplate" @change="search">
            <el-radio-button :label="''">全部</el-radio-button>
            <el-radio-button :label="1">套餐模板</el-radio-button>
            <el-radio-button :label="0">定制方案</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item>
          <el-input v-model="query.keyword" placeholder="方案名称" clearable @change="search" style="width:200px;" />
          <el-button type="primary" plain style="margin-left:8px;" @click="$router.push('/plan/edit')">+ 新建方案</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-table :data="list" v-loading="loading" stripe @row-click="goEdit" style="cursor:pointer;">
      <el-table-column prop="plan.name" label="方案名称" min-width="160" />
      <el-table-column label="类型" width="100">
        <template #default="{ row }">{{ row.plan.isTemplate ? '📦 模板' : '🎯 定制' }}</template>
      </el-table-column>
      <el-table-column label="总金额" width="140">
        <template #default="{ row }">{{ row.plan.totalAmount ? (row.plan.totalAmount / 100).toLocaleString() : 0 }} 元</template>
      </el-table-column>
      <el-table-column label="折扣" width="100">
        <template #default="{ row }">{{ row.plan.discount ? (row.plan.discount / 100).toLocaleString() : 0 }} 元</template>
      </el-table-column>
      <el-table-column label="最终金额" width="140">
        <template #default="{ row }"><b>{{ row.plan.finalAmount ? (row.plan.finalAmount / 100).toLocaleString() : 0 }} 元</b></template>
      </el-table-column>
      <el-table-column prop="plan.status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.plan.status === 'ACCEPTED' ? 'success' : row.plan.status === 'FINALIZED' ? 'warning' : 'info'" size="small">{{ {DRAFT:'草稿',FINALIZED:'已定稿',ACCEPTED:'已采纳'}[row.plan.status] || row.plan.status }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="服务项" width="80">
        <template #default="{ row }">{{ row.items?.length || 0 }} 项</template>
      </el-table-column>
    </el-table>
    <el-pagination v-if="total > query.pageSize" v-model:current-page="query.page" v-model:page-size="query.pageSize" :total="total" layout="prev, pager, next" @change="fetchData" style="margin-top:16px;" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getPlanPage } from '@/utils/api'

const router = useRouter()
const list = ref([])
const total = ref(0)
const loading = ref(false)
const query = reactive({ page: 1, pageSize: 10, isTemplate: '', keyword: '' })

async function fetchData() {
  loading.value = true
  try {
    const res = await getPlanPage(query)
    list.value = res.data?.records || []
    total.value = res.data?.total || 0
  } catch (e) { list.value = [] } finally { loading.value = false }
}

function search() { query.page = 1; fetchData() }
function goEdit(row) { router.push(`/plan/edit/${row.plan.id}`) }
onMounted(fetchData)
</script>
