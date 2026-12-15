<template>
  <div class="min-h-screen flex items-center justify-center p-6">
    <div class="card max-w-md w-full p-8">
      <div class="text-center mb-8">
        <h1 class="text-2xl font-black text-unifique-blue dark:text-unifique-green">Criar Conta</h1>
        <p class="text-sm text-slate-400 mt-2">Junte-se à Unifique Cloud</p>
      </div>

      <form @submit.prevent="handleSignup" class="space-y-4">
        <div v-if="refCode" class="bg-green-50 dark:bg-green-900/10 rounded-lg p-3 text-xs text-center text-green-700 dark:text-green-400">
          <UIcon name="i-lucide-gift" class="w-4 h-4 mr-1 inline" />
          Você foi indicado por: <strong>{{ sanitizeName(refCode) }}</strong>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-500 uppercase mb-1.5">Nome completo</label>
          <UInput v-model="form.name" placeholder="Seu nome" size="lg" required />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-500 uppercase mb-1.5">Email</label>
          <UInput v-model="form.email" type="email" placeholder="seu@email.com" size="lg" required />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-500 uppercase mb-1.5">Usuário</label>
          <UInput v-model="form.username" placeholder="nome.usuario" size="lg" required />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-500 uppercase mb-1.5">Senha</label>
          <UInput v-model="form.password" type="password" placeholder="********" size="lg" required />
        </div>

        <p v-if="error" class="text-xs text-red-500">{{ error }}</p>
        <p v-if="success" class="text-xs text-green-500">{{ success }}</p>

        <UButton type="submit" :loading="loading" class="w-full bg-unifique-green hover:bg-[#95ba33] text-white font-bold py-2.5" size="lg">
          Criar Conta
        </UButton>
      </form>

      <p class="text-center text-xs text-slate-400 mt-6">
        Já tem conta?
        <NuxtLink to="/login" class="text-unifique-blue dark:text-unifique-green font-bold hover:underline">Fazer login</NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  layout: 'empty'
})

const route = useRoute()
const router = useRouter()
const refCode = route.query.ref as string || ''

const form = ref({ name: '', email: '', username: '', password: '' })
const loading = ref(false)
const error = ref('')
const success = ref('')

async function handleSignup() {
  loading.value = true
  error.value = ''
  success.value = ''
  try {
    const body: Record<string, string> = {
      name: form.value.name,
      email: form.value.email,
      username: form.value.username,
      password: form.value.password
    }
    if (refCode) body.ref = refCode
    await $fetch('/api/signup', {
      method: 'POST',
      body,
      credentials: 'include'
    })
    success.value = 'Conta criada com sucesso! Redirecionando...'
    setTimeout(() => router.push('/login'), 2000)
  } catch (e: unknown) {
    error.value = (e as { data?: { error?: string } })?.data?.error || 'Erro ao criar conta'
  } finally {
    loading.value = false
  }
}
</script>
