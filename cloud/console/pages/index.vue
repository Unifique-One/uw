<script setup lang="ts">
const authStore = useAuthStore()

// Immediate redirect
if (process.client) {
  if (authStore.isAuthenticated) {
    navigateTo('/projects', { replace: true })
  } else {
    navigateTo('/login', { replace: true })
  }
}
</script>

<template>
  <div class="loading-screen">
    <div class="spinner"></div>
  </div>
</template>

<style scoped>
.loading-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #05081f;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(126, 161, 255, 0.3);
  border-top-color: #7ea1ff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
