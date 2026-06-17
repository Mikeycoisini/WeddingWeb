<template>
  <router-view />
</template>

<script setup>
import { useUserStore } from '@/stores/user'
const userStore = useUserStore()

// 初始化：从 localStorage 恢复登录状态
userStore.restore()
</script>
