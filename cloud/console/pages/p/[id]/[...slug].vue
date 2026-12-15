<template>
  <div v-if="loading" class="min-h-screen bg-slate-100 dark:bg-[#0a0e1a] flex items-center justify-center">
    <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ['auth']
})

const route = useRoute()
const router = useRouter()
const projectStore = useProjectStore()

const loading = ref(true)

const projectId = route.params.id as string
const slug = ((route.params.slug as string[]) || []).join('/')

async function loadAndRedirect() {
  loading.value = true

  if (!projectStore.projects.length) {
    await projectStore.fetchProjects()
  }

  const project = projectStore.projects.find(p => p.id.startsWith(projectId))
  if (project) {
    projectStore.setCurrentProject(project)
  }

  if (slug === 'dashboard' || slug === '' || !slug) {
    await router.replace('/dashboard')
  } else {
    await router.replace(`/${slug}`)
  }
}

onMounted(() => {
  loadAndRedirect()
})
</script>
