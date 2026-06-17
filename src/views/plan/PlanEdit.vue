<template>
  <div v-loading="loading">
    <el-card shadow="hover" style="margin-bottom:16px;">
      <template #header>
        <b>{{ isEdit ? '编辑方案' : '新建方案' }}</b>
        <el-button size="small" style="float:right;" @click="$router.push('/plan')">返回列表</el-button>
      </template>
      <el-form :model="form" label-width="120px">
        <el-row :gutter="16">
          <el-col :span="12"><el-form-item label="方案名称"><el-input v-model="form.name" /></el-form-item></el-col>
          <el-col :span="6"><el-form-item label="类型">
            <el-radio-group v-model="form.isTemplate">
              <el-radio :label="0">定制方案</el-radio>
              <el-radio :label="1">套餐模板</el-radio>
            </el-radio-group>
          </el-form-item></el-col>
          <el-col :span="6"><el-form-item label="状态">
            <el-select v-model="form.status">
              <el-option label="草稿" value="DRAFT" />
              <el-option label="已定稿" value="FINALIZED" />
              <el-option label="已采纳" value="ACCEPTED" />
            </el-select>
          </el-form-item></el-col>
        </el-row>
        <el-form-item label="说明"><el-input v-model="form.description" type="textarea" :rows="2" /></el-form-item>
      </el-form>
    </el-card>

    <!-- 服务项管理 -->
    <el-card shadow="hover">
      <template #header>
        <b>📦 服务项</b>
        <el-button size="small" type="primary" plain style="float:right;" @click="addItemRow">+ 添加服务项</el-button>
      </template>
      <el-table :data="items" stripe>
        <el-table-column type="index" label="#" width="50" />
        <el-table-column label="类型" width="140">
          <template #default="{ row, $index }">
            <el-select v-model="row.itemType" size="small">
              <el-option v-for="t in types" :key="t.value" :label="t.label" :value="t.value" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="名称" min-width="160">
          <template #default="{ row }"><el-input v-model="row.name" size="small" /></template>
        </el-table-column>
        <el-table-column label="数量" width="80">
          <template #default="{ row }"><el-input-number v-model="row.quantity" :min="1" size="small" style="width:70px;" @change="recalc" /></template>
        </el-table-column>
        <el-table-column label="单价(元)" width="120">
          <template #default="{ row }"><el-input-number v-model="row.unitPrice" :min="0" size="small" style="width:110px;" @change="recalc" /></template>
        </el-table-column>
        <el-table-column label="小计(元)" width="120">
          <template #default="{ row }"><b>{{ (row.quantity * row.unitPrice).toLocaleString() }}</b></template>
        </el-table-column>
        <el-table-column label="操作" width="60">
          <template #default="{ $index }">
            <el-button size="small" type="danger" link @click="items.splice($index, 1); recalc()">×</el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 合计 -->
      <div style="text-align:right;margin-top:16px;font-size:16px;">
        <span>合计：<b>{{ totalAmount.toLocaleString() }} 元</b></span>
        <span style="margin-left:20px;">折扣：<el-input-number v-model="discount" :min="0" size="small" style="width:120px;" @change="recalc" /> 元</span>
        <span style="margin-left:20px;font-size:18px;color:var(--wedding-primary-dark);">最终：<b>{{ finalAmount.toLocaleString() }} 元</b></span>
      </div>
    </el-card>

    <div style="text-align:center;margin-top:20px;">
      <el-button type="primary" size="large" :loading="saving" @click="handleSave">保存方案</el-button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getPlanDetail, createPlan, updatePlan } from '@/utils/api'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const isEdit = computed(() => !!route.params.id)
const loading = ref(false)
const saving = ref(false)
const items = ref([])
const discount = ref(0)

const totalAmount = computed(() => items.value.reduce((s, i) => s + (i.quantity || 0) * (i.unitPrice || 0) * 100, 0))
const finalAmount = computed(() => totalAmount.value - discount.value * 100)

const form = ref({ name: '', isTemplate: 0, status: 'DRAFT', description: '' })
const types = [
  { label: '司仪', value: 'EMCEE' }, { label: '摄影', value: 'PHOTOGRAPHY' },
  { label: '摄像', value: 'VIDEOGRAPHY' }, { label: '化妆', value: 'MAKEUP' },
  { label: '车队', value: 'CAR_FLEET' }, { label: '场地', value: 'VENUE' },
  { label: '布置', value: 'DECORATION' }, { label: '材料', value: 'MATERIAL' },
]

function addItemRow() {
  items.value.push({ itemType: 'PHOTOGRAPHY', name: '', quantity: 1, unitPrice: 0 })
}

function recalc() { /* 自动响应式计算 */ }

async function handleSave() {
  saving.value = true
  try {
    const data = {
      ...form.value,
      totalAmount: totalAmount.value,
      discount: discount.value * 100,
      finalAmount: finalAmount.value,
      items: items.value.map(i => ({
        itemType: i.itemType, name: i.name, quantity: i.quantity,
        unitPrice: i.unitPrice * 100, remark: '', sortOrder: 0,
      })),
    }
    if (isEdit.value) {
      await updatePlan(route.params.id, data)
      ElMessage.success('编辑成功')
    } else {
      await createPlan(data)
      ElMessage.success('创建成功')
    }
    router.push('/plan')
  } catch (e) { /* handled */ } finally { saving.value = false }
}

onMounted(async () => {
  if (!isEdit.value) { addItemRow(); return }
  loading.value = true
  try {
    const res = await getPlanDetail(route.params.id)
    const d = res.data
    form.value = { name: d.plan.name, isTemplate: d.plan.isTemplate, status: d.plan.status, description: d.plan.description }
    items.value = (d.items || []).map(i => ({ ...i, unitPrice: i.unitPrice / 100 }))
    discount.value = (d.plan.discount || 0) / 100
  } catch (e) { /* handled */ } finally { loading.value = false }
})
</script>
