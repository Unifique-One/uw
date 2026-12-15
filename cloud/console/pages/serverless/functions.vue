<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center mb-6">
      <div>
        <h1 class="text-xl font-black text-slate-800 dark:text-slate-100">Funções Serverless</h1>
        <p class="text-xs text-slate-400 mt-1">Catálogo de funções disponíveis para invocação sob demanda</p>
      </div>
      <button @click="showCreateModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
        <UIcon name="i-lucide-plus" class="w-4 h-4" />
        <span>Nova Função</span>
      </button>
    </div>

    <div v-if="store.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <div v-else-if="store.error" class="card p-6">
      <div class="flex items-center gap-3 text-amber-600">
        <UIcon name="i-lucide-alert-triangle" class="w-5 h-5" />
        <p class="text-sm">{{ store.error }}</p>
      </div>
      <p class="text-xs text-slate-400 mt-2">Verifique se o servidor OpenWhisk está acessível.</p>
    </div>

    <div v-else-if="store.functions.length === 0" class="card p-12 text-center">
      <UIcon name="i-lucide-zap-off" class="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
      <h3 class="text-lg font-black text-slate-500 dark:text-slate-400">Nenhuma função encontrada</h3>
      <p class="text-xs text-slate-400 mt-1 mb-6">Crie sua primeira função serverless para começar.</p>
      <button @click="showCreateModal = true" class="bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold px-5 py-2.5 rounded-lg text-xs transition">
        <UIcon name="i-lucide-plus" class="w-4 h-4 mr-1 inline" />
        Criar Primeira Função
      </button>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="fn in store.functions" :key="fn.name" @click="showDetail(fn)" class="card p-5 cursor-pointer group hover:border-unifique-blue dark:hover:border-unifique-green transition-all">
        <div class="flex items-start justify-between mb-3">
          <div :class="['p-2.5 rounded-xl', fn.publish ? 'bg-green-100 dark:bg-green-900/20 text-green-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-400']">
            <UIcon name="i-lucide-zap" class="w-5 h-5" />
          </div>
          <span :class="['text-[9px] font-semibold px-2 py-1 rounded uppercase tracking-wide', fn.publish ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-400']">
            {{ fn.publish ? 'Publicado' : 'Rascunho' }}
          </span>
        </div>
        <h3 class="text-sm font-black text-slate-800 dark:text-slate-100 mb-1 truncate">{{ sanitizeName(fn.name) }}</h3>
        <p class="text-[10px] font-mono text-slate-400 mb-3">{{ sanitizeName(getAnnotation(fn, 'description') || fn.exec?.kind || '---') }}</p>
        <div class="flex items-center gap-3 text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-code-2" class="w-3 h-3" />
            {{ fn.exec?.kind || '?' }}
          </span>
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-clock" class="w-3 h-3" />
            {{ (fn.limits?.timeout || 60000) / 1000 }}s
          </span>
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-database" class="w-3 h-3" />
            {{ fn.limits?.memory || 256 }}MB
          </span>
        </div>
      </div>
    </div>

    <UModal v-model="showDetailModal">
      <div class="p-6 bg-white dark:bg-[#141824] max-h-[80vh] overflow-y-auto">
        <div v-if="selectedFn">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-black text-unifique-blue dark:text-unifique-green flex items-center gap-2">
              <UIcon name="i-lucide-zap" class="w-5 h-5" />
              {{ selectedFn.name }}
            </h3>
            <button @click="showDetailModal = false" class="text-slate-400 hover:text-slate-600">
              <UIcon name="i-lucide-x" class="w-5 h-5" />
            </button>
          </div>

          <div class="space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div class="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                <p class="text-[9px] uppercase tracking-wide text-slate-400">Runtime</p>
                <p class="text-sm font-bold text-slate-700 dark:text-slate-200">{{ sanitizeName(selectedFn.exec?.kind || '---') }}</p>
              </div>
              <div class="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                <p class="text-[9px] uppercase tracking-wide text-slate-400">Status</p>
                <p class="text-sm font-bold" :class="selectedFn.publish ? 'text-green-600' : 'text-slate-400'">{{ selectedFn.publish ? 'Publicado' : 'Rascunho' }}</p>
              </div>
              <div class="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                <p class="text-[9px] uppercase tracking-wide text-slate-400">Timeout</p>
                <p class="text-sm font-bold text-slate-700 dark:text-slate-200">{{ (selectedFn.limits?.timeout || 60000) / 1000 }}s</p>
              </div>
              <div class="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                <p class="text-[9px] uppercase tracking-wide text-slate-400">Memória</p>
                <p class="text-sm font-bold text-slate-700 dark:text-slate-200">{{ selectedFn.limits?.memory || 256 }}MB</p>
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">Payload de Entrada (JSON)</label>
              <textarea v-model="invokePayload" rows="5" class="w-full p-3 border border-slate-200 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-xs font-mono" placeholder='{"nome": "Mundo"}'></textarea>
            </div>

            <div v-if="invokeResult" class="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
              <p class="text-[9px] uppercase tracking-wide text-slate-400 mb-2">Resultado</p>
              <pre class="text-xs font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{{ JSON.stringify(invokeResult, null, 2) }}</pre>
            </div>

            <div class="flex gap-3">
              <UButton class="flex-1 btn-primary" @click="doInvoke" :loading="invoking">
                <UIcon name="i-lucide-play" class="w-4 h-4 mr-1" />
                Invocar Função
              </UButton>
              <UButton v-if="selectedFn.publish" color="gray" variant="outline" @click="showWebUrl">
                <UIcon name="i-lucide-globe" class="w-4 h-4" />
              </UButton>
              <UButton color="red" variant="outline" @click="doDelete" :loading="deleting">
                <UIcon name="i-lucide-trash-2" class="w-4 h-4" />
              </UButton>
            </div>
          </div>
        </div>
      </div>
    </UModal>

    <UModal v-model="showCreateModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-black text-unifique-blue dark:text-unifique-green mb-4">Nova Função Serverless</h3>
        <form @submit.prevent="createFunction" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome da Função</label>
            <UInput v-model="newFn.name" placeholder="Ex: hello-world" size="lg" required />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Runtime</label>
            <USelect v-model="newFn.runtime" :options="runtimes" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Código</label>
            <UTextarea v-model="newFn.code" :placeholder="codePlaceholder" rows="8" class="font-mono text-xs" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Timeout (s)</label>
              <UInput v-model.number="newFn.timeout" type="number" placeholder="60" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Memória (MB)</label>
              <UInput v-model.number="newFn.memory" type="number" placeholder="256" />
            </div>
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creating">
              Criar Função
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>
  </div>
</template>

<script setup lang="ts">
import { useServerlessStore } from '~/stores/serverless'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const store = useServerlessStore()
const router = useRouter()

const showDetailModal = ref(false)
const showCreateModal = ref(false)
const selectedFn = ref<import('~/stores/serverless').ServerlessFunction | null>(null)
const invokePayload = ref('{\n  "nome": "Mundo"\n}')
const invokeResult = ref<unknown>(null)
const invoking = ref(false)
const deleting = ref(false)
const creating = ref(false)

const runtimes = [
  { label: 'Node.js 20', value: 'nodejs:20' },
  { label: 'Node.js 18', value: 'nodejs:18' },
  { label: 'Python 3.11', value: 'python:3.11' },
  { label: 'Python 3.10', value: 'python:3.10' },
  { label: 'Go 1.20', value: 'go:1.20' },
  { label: 'PHP 8.1', value: 'php:8.1' },
  { label: 'Java 8', value: 'java:8' },
  { label: 'Swift 5.7', value: 'swift:5.7' },
  { label: 'Swift 5.3', value: 'swift:5.3' },
  { label: 'Ruby 2.5', value: 'ruby:2.5' },
  { label: 'Rust 1.34', value: 'rust:1.34' },
  { label: '.NET 6', value: 'dotnet:6.0' },
  { label: '.NET Core 3.1', value: 'dotnet:3.1' },
  { label: 'Blackbox', value: 'blackbox' }
]

const codePlaceholder = computed(() => {
  switch (newFn.value.runtime) {
    case 'nodejs:20':
    case 'nodejs:18':
      return `function main(params) {
  return { msg: 'Hello ' + (params.nome || 'World') };
}`
    case 'python:3.11':
    case 'python:3.9':
      return `def main(params):
    name = params.get('nome', 'World')
    return {'msg': f'Hello {name}'}`
    case 'go:1.21':
      return `package main

func Main(params map[string]interface{}) map[string]interface{} {
    name, _ := params["nome"].(string)
    if name == "" {
        name = "World"
    }
    return map[string]interface{}{"msg": "Hello " + name}
}`
    case 'php:8.3':
      return `<?php
function main(array $params) {
    $name = $params['nome'] ?? 'World';
    return ['msg' => "Hello $name"];
}`
    default:
      return `// Code for ${newFn.value.runtime}`
  }
})

const newFn = ref({
  name: '',
  runtime: 'nodejs:20',
  code: `function main(params) {
  return { msg: 'Hello ' + (params.nome || 'World') };
}`,
  timeout: 60,
  memory: 256
})

onMounted(() => {
  store.fetchFunctions()
})

function showDetail(fn: import('~/stores/serverless').ServerlessFunction) {
  selectedFn.value = fn
  invokePayload.value = '{\n  "nome": "Mundo"\n}'
  invokeResult.value = null
  showDetailModal.value = true
}

function getAnnotation(fn: import('~/stores/serverless').ServerlessFunction, key: string): unknown {
  const ann = fn.annotations?.find(a => a.key === key)
  return ann?.value
}

async function doInvoke() {
  if (!selectedFn.value) return
  invoking.value = true
  try {
    let payload = {}
    try {
      payload = JSON.parse(invokePayload.value)
    } catch {
      payload = { raw: invokePayload.value }
    }
    const result = await store.invokeFunction(selectedFn.value.name, payload)
    invokeResult.value = result
  } catch (e: unknown) {
    invokeResult.value = { error: (e as { data?: { error?: string } })?.data?.error || (e as Error).message }
  } finally {
    invoking.value = false
  }
}

function showWebUrl() {
  if (!selectedFn.value) return
  const url = `https://console.denck.sbs/api/serverless/functions/${selectedFn.value.name}/web`
  const toast = useToast()
  toast.add({ title: 'URL Web Action', description: url, icon: 'i-lucide-link', color: 'blue' })
}

async function doDelete() {
  if (!selectedFn.value) return
  deleting.value = true
  try {
    await store.deleteFunction(selectedFn.value.name)
    showDetailModal.value = false
    const toast = useToast()
    toast.add({ title: 'Função excluída', description: `Função "${selectedFn.value.name}" excluída`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch (e: unknown) {
    const toast = useToast()
    toast.add({ title: 'Erro', description: (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao excluir função', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    deleting.value = false
  }
}

async function createFunction() {
  creating.value = true
  try {
    const body: Record<string, unknown> = {
      name: newFn.value.name,
      exec: { kind: newFn.value.runtime, code: newFn.value.code },
      limits: { timeout: Number(newFn.value.timeout) || 60, memory: Number(newFn.value.memory) || 256, logsize: 10 },
      publish: true
    }
    await $fetch('/api/serverless/functions', {
      method: 'POST',
      body,
      credentials: 'include'
    })
    showCreateModal.value = false
    newFn.value = {
      name: '',
      runtime: 'nodejs:20',
      code: `function main(params) {
  return { msg: 'Hello ' + (params.nome || 'World') };
}`,
      timeout: 60,
      memory: 256
    }
    store.fetchFunctions()
    const toast = useToast()
    toast.add({ title: 'Função criada', description: `Função "${newFn.value.name}" criada com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch (e: unknown) {
    const errMsg = (e as { data?: { error?: string } })?.data?.error
    const toast = useToast()
    toast.add({ title: 'Erro', description: errMsg || (e as Error).message || 'Erro ao criar função', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creating.value = false
  }
}
</script>
