import { useAuthStore } from '~/stores/auth'
import { useProjectStore } from '~/stores/project'

export default defineNuxtRouteMiddleware((to, from) => {
  const authStore = useAuthStore()

  // Permite callback OIDC (Authenik) completar antes de validar sessão
  if (to.query && to.query.code) {
    return
  }
  
  // Allow access to login page
  if (to.path === '/login') {
    if (authStore.isAuthenticated) {
      return navigateTo('/projects')
    }
    return
  }
  
  // Redirect to login if not authenticated
  if (!authStore.isAuthenticated) {
    return navigateTo('/login')
  }
  
  // Skip project check for /p/ routes (handled by the catch-all page)
  if (to.path.startsWith('/p/')) {
    return
  }
  
  // Check project selection for console pages
  if (to.path.startsWith('/dashboard') || to.path.startsWith('/compute') || 
      to.path.startsWith('/storage') || to.path.startsWith('/network') ||
      to.path.startsWith('/dns') || to.path.startsWith('/infra') || 
      to.path.startsWith('/serverless') || to.path.startsWith('/iam')) {
    const projectStore = useProjectStore()
    if (!projectStore.currentProject) {
      return navigateTo('/projects')
    }
  }
})
