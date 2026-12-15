import { useAuthStore } from '~/stores/auth'

export default defineNuxtPlugin(async () => {
  if (!process.client) return

  const url = new URL(window.location.href)
  const code = url.searchParams.get('code')
  if (!code) return

  const verifier = sessionStorage.getItem('pkce_verifier') || localStorage.getItem('pkce_verifier')
  const redirectUri = sessionStorage.getItem('oidc_redirect') || localStorage.getItem('oidc_redirect') || (window.location.origin + '/dashboard')
  const auth = useAuthStore()

  const cleanup = () => {
    sessionStorage.removeItem('pkce_verifier')
    sessionStorage.removeItem('oidc_redirect')
    localStorage.removeItem('pkce_verifier')
    localStorage.removeItem('oidc_redirect')
  }

  if (!verifier) {
    cleanup()
    url.searchParams.delete('code')
    url.searchParams.delete('state')
    window.history.replaceState({}, '', url.pathname)
    window.location.replace('/login')
    return
  }

  try {
    const tokenRes = await $fetch<any>(window.location.origin + '/application/o/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: 'unifique-console',
        code_verifier: verifier,
      }).toString(),
    })

    const accessToken = tokenRes.access_token
    let username = 'usuario'
    let email = ''
    if (accessToken) {
      try {
        const info = await $fetch<any>(window.location.origin + '/application/o/userinfo/', {
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        username = info.preferred_username || info.email || info.nickname || info.name || info.sub || username
        email = info.email || `${username}@unifique.cloud`
      } catch {}
    }

    localStorage.setItem('console_user', username)
    localStorage.setItem('idp_access_token', accessToken || '')
    cleanup()

    auth.$patch({
      isAuthenticated: true,
      token: accessToken || 'oidc',
      user: { id: username, username, email, role: 'admin' as const },
      loginError: '',
    })

    window.location.replace('/projects')
  } catch (e) {
    console.error('OIDC callback error', e)
    cleanup()
    window.location.replace('/login?err=oidc')
  }
})
