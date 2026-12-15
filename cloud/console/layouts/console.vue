<template>
  <div v-if="authStore.isAuthenticated" class="flex h-screen overflow-hidden text-slate-800 dark:text-slate-200">
    <ConsoleSidebar />
    <div class="flex-1 flex flex-col overflow-hidden">
      <ConsoleHeader />
      <main class="flex-1 overflow-y-auto bg-slate-100 dark:bg-[#0a0e1a] p-8">
        <slot />
      </main>
    </div>
  </div>
  <AuthLayout v-else />
</template>

<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'
import ConsoleSidebar from '~/components/console/Sidebar.vue'
import ConsoleHeader from '~/components/console/Header.vue'
import AuthLayout from '~/layouts/auth.vue'

const authStore = useAuthStore()
</script>
