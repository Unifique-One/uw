<template>
  <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#070b14;color:#e2e8f0;font-family:Inter,sans-serif;">
    <p>Redirecionando...</p>
  </div>
</template>
<script setup>
import { useAuthStore } from '~/stores/auth'
const route = useRoute()
const raw = String(route.params.id || '')
const id = raw.startsWith('id=') ? raw.slice(3) : raw
onMounted(async () => {
  if (id) localStorage.setItem('tenant_id', id)
  // Se já existe sessão ativa no IDP, não pedir credenciais novamente
  try {
    const me = await $fetch<any>(window.location.origin + '/api/v3/core/users/me/', { credentials: 'include' })
    const u = me?.user || me
    const username = u?.username || u?.email
    if (username && u?.pk) {
      localStorage.setItem('console_user', username)
      localStorage.setItem('idp_session', '1')
      const auth = useAuthStore()
      auth.$patch({ isAuthenticated: true, token: 'session', user: { id: String(u.pk), username, email: u.email || `${username}@unifique.cloud`, role: 'admin' }, loginError: '' })
      return navigateTo('/projects')
    }
  } catch {}

  // Sem sessão: vai para login (somente e-mail no primeiro passo)
  return navigateTo(id ? `/login?tenant=${encodeURIComponent(id)}` : '/login')
})
</script>
