<template>
  <header class="h-14 bg-white dark:bg-[#0f1419] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-6">
    <div class="flex items-center gap-3 min-w-0">
      <h2 class="text-sm font-semibold text-slate-800 dark:text-slate-100 tracking-tight truncate">{{ pageTitle }}</h2>
      <div class="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block"></div>
      <div ref="switcherEl" class="relative" v-if="projectStore.currentProject || projectStore.projects.length > 0">
        <button
          @click="showProjectSwitcher = !showProjectSwitcher"
          class="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
        >
          <UIcon name="i-mdi-folder-outline" class="w-4 h-4 text-slate-500" />
          <span class="max-w-[180px] truncate">{{ projectStore.currentProject ? projectStore.currentProject.name : 'Selecionar Projeto' }}</span>
          <UIcon name="i-mdi-chevron-down" class="w-4 h-4 text-slate-400" />
        </button>
        <div v-if="showProjectSwitcher" class="absolute top-full left-0 mt-1 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg z-50 py-1">
          <div v-for="p in projectStore.projects" :key="p.id" @click="switchProject(p)" class="flex items-center gap-2.5 px-3 py-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 text-xs" :class="projectStore.currentProject?.id === p.id ? 'bg-slate-50 dark:bg-slate-700 font-medium text-unifique-blue dark:text-unifique-green' : 'text-slate-600 dark:text-slate-300'">
            <UIcon name="i-mdi-folder-outline" class="w-4 h-4 shrink-0" />
            <span class="truncate">{{ p.name }}</span>
            <UIcon v-if="projectStore.currentProject?.id === p.id" name="i-mdi-check" class="w-4 h-4 ml-auto text-unifique-green" />
          </div>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <NuxtLink to="/finops/overview" class="header-action hidden md:inline-flex">
        <UIcon name="i-mdi-wallet-outline" class="w-4 h-4" />
        <span>Criação de Carteira</span>
      </NuxtLink>
      <NuxtLink to="/projects" class="header-action hidden md:inline-flex">
        <UIcon name="i-mdi-plus-box-outline" class="w-4 h-4" />
        <span>Adicionar Recursos de Cloud Privada</span>
      </NuxtLink>
      <button class="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" title="Buscar">
        <UIcon name="i-mdi-magnify" class="w-5 h-5" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { useProjectStore } from '~/stores/project'

const route = useRoute()
const router = useRouter()
const projectStore = useProjectStore()

const showProjectSwitcher = ref(false)
const switcherEl = ref<HTMLElement | null>(null)

const switchProject = (project: any) => {
  projectStore.setCurrentProject(project)
  showProjectSwitcher.value = false
  router.push(`/p/${project.id}/dashboard`)
}

onMounted(() => {
  document.addEventListener('click', (e) => {
    if (switcherEl.value && !switcherEl.value.contains(e.target as Node)) {
      showProjectSwitcher.value = false
    }
  })
})

const pageTitle = computed(() => {
  const segment = route.path.split('/').filter(Boolean).pop() || ''
  return segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ') || 'Console Unifique'
})
</script>

<style scoped>
.header-action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 500;
  color: #475569;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #fff;
  transition: all 0.15s ease;
}
.header-action:hover { border-color: #cbd5e1; background: #f8fafc; color: #0f172a; }
:global(.dark) .header-action { color: #cbd5e1; border-color: #334155; background: #1e293b; }
:global(.dark) .header-action:hover { background: #273449; color: #f1f5f9; }
</style>
