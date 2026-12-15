<template>
  <div class="space-y-4">
    <div class="flex justify-between items-center mb-6">
      <div class="flex space-x-2">
        <button @click="showRegisterModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Registrar Template</span>
        </button>
      </div>
      <div class="text-xs text-slate-400 font-bold">
        {{ computeStore.templates.length }} template{{ computeStore.templates.length !== 1 ? 's' : '' }} disponí{{ computeStore.templates.length !== 1 ? 'veis' : 'vel' }}
      </div>
    </div>

    <!-- Register Template Modal -->
    <UModal v-model="showRegisterModal">
      <div class="p-6 bg-white dark:bg-slate-800 max-h-[85vh] overflow-y-auto">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4 flex items-center gap-2">
          <UIcon name="i-lucide-upload" class="w-5 h-5" />
          Registrar Template
        </h3>
        <form @submit.prevent="handleRegister" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Nome do Template</label>
            <UInput v-model="form.name" required placeholder="Ex: Ubuntu-24.04" size="lg" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">URL da Imagem</label>
            <UInput v-model="form.url" required type="url" placeholder="https://example.com/ubuntu-24.04.qcow2" size="lg" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Zona</label>
              <USelect v-model="form.zoneId" :options="zoneOptions" size="lg" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Formato</label>
              <USelect v-model="form.format" :options="[{label:'QCOW2',value:'QCOW2'},{label:'RAW',value:'RAW'},{label:'VHD',value:'VHD'},{label:'OVA',value:'OVA'}]" size="lg" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Hypervisor</label>
            <USelect v-model="form.hypervisor" :options="[{label:'KVM',value:'KVM'},{label:'VMware',value:'VMware'},{label:'XenServer',value:'XenServer'}]" size="lg" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Tipo de SO</label>
            <UInput v-model="form.osTypeId" placeholder="ID do OS Type (ex: 183 para Ubuntu)" size="lg" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">Descrição</label>
            <UInput v-model="form.displayText" placeholder="Ex: Ubuntu 24.04 LTS - 64-bit" size="lg" />
          </div>
          <div class="flex items-center gap-6">
            <label class="flex items-center gap-2">
              <input type="checkbox" v-model="form.passwordEnabled" class="rounded border-slate-300 text-unifique-green" />
              <span class="text-xs text-slate-600 dark:text-slate-400">Password Enabled</span>
            </label>
            <label class="flex items-center gap-2">
              <input type="checkbox" v-model="form.isPublic" class="rounded border-slate-300 text-unifique-green" />
              <span class="text-xs text-slate-600 dark:text-slate-400">Público</span>
            </label>
          </div>
          <div v-if="registerError" class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p class="text-xs text-red-800 dark:text-red-200">{{ registerError }}</p>
          </div>
          <div v-if="registerResult" class="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
            <p class="text-xs text-green-800 dark:text-green-200">
              Template "{{ registerResult.name }}" registrado com sucesso!
            </p>
          </div>
          <div class="flex gap-3 pt-2">
            <UButton type="submit" v-if="!registerResult" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="registerLoading">
              Registrar Template
            </UButton>
            <UButton v-else class="flex-1 btn-primary" @click="closeRegisterModal">
              Concluído
            </UButton>
            <UButton v-if="!registerResult" type="button" color="gray" variant="outline" class="px-6" @click="closeRegisterModal">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Loading -->
    <div v-if="computeStore.loading" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <!-- Error -->
    <div v-else-if="computeStore.error" class="card p-6 text-red-500 text-sm">
      {{ computeStore.error }}
    </div>

    <!-- Empty -->
    <div v-else-if="computeStore.templates.length === 0" class="card p-12 text-center text-slate-400 text-sm">
      <UIcon name="i-lucide-disc" class="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p>Nenhum template encontrado.</p>
      <button @click="showRegisterModal = true" class="text-unifique-blue hover:text-unifique-green font-bold mt-2">Registrar template</button>
    </div>

    <!-- Template Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div v-for="tmpl in computeStore.templates" :key="tmpl.id" class="card p-5 group hover:border-unifique-blue transition-all">
        <div class="flex items-start space-x-3 mb-4">
          <div class="p-2.5 rounded-lg bg-slate-100 text-unifique-blue group-hover:bg-unifique-blue group-hover:text-white transition-all">
            <UIcon :name="tmpl.osType?.toLowerCase().includes('windows') ? 'i-lucide-monitor' : 'i-lucide-terminal'" class="w-5 h-5" />
          </div>
          <div class="flex-1 min-w-0">
            <h4 class="text-sm font-bold text-unifique-blue truncate">{{ sanitizeName(tmpl.name) }}</h4>
            <p class="text-[10px] text-slate-400 truncate">{{ sanitizeName(tmpl.displayText) }}</p>
          </div>
        </div>
        <div class="space-y-1.5 text-[10px]">
          <div class="flex justify-between">
            <span class="text-slate-500">SO</span>
            <span class="font-semibold text-slate-700">{{ sanitizeName(tmpl.osType) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Zona</span>
            <span class="font-semibold text-slate-700">{{ tmpl.zoneName }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Tamanho</span>
            <span class="font-semibold text-slate-700">{{ formatSize(tmpl.size) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-slate-500">Status</span>
            <span :class="['font-semibold', tmpl.isReady ? 'text-green-600' : 'text-amber-500']">
              {{ tmpl.isReady ? 'Pronto' : tmpl.status }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

import { sanitizeName } from '~/composables/useSanitize'

const computeStore = useComputeStore()
const { getApiBase } = computeStore

const showRegisterModal = ref(false)
const registerLoading = ref(false)
const registerError = ref('')
const registerResult = ref<{ id: string; name: string } | null>(null)

const form = reactive({
  name: '',
  url: '',
  zoneId: '',
  hypervisor: 'KVM',
  format: 'QCOW2',
  osTypeId: '',
  displayText: '',
  passwordEnabled: true,
  isPublic: false
})

const zoneOptions = computed(() => [
  { label: 'Selecione a zona...', value: '' },
  ...computeStore.zones.map((z: { id: string; name: string }) => ({ label: z.name, value: z.id }))
])

function formatSize(bytes: number): string {
  if (!bytes) return '---'
  const gb = bytes / (1024 * 1024 * 1024)
  if (gb >= 1) return gb.toFixed(1) + ' GB'
  const mb = bytes / (1024 * 1024)
  return mb.toFixed(0) + ' MB'
}

function closeRegisterModal() {
  showRegisterModal.value = false
  registerResult.value = null
  registerError.value = ''
  form.name = ''
  form.url = ''
  form.zoneId = ''
  form.hypervisor = 'KVM'
  form.format = 'QCOW2'
  form.osTypeId = ''
  form.displayText = ''
  form.passwordEnabled = true
  form.isPublic = false
}

async function handleRegister() {
  registerError.value = ''
  registerResult.value = null
  if (!form.name || !form.url) {
    registerError.value = 'Nome e URL são obrigatórios.'
    return
  }
  registerLoading.value = true
  try {
    const auth = useAuthStore()
    const res = await $fetch<{ id: string; name: string }>(`${getApiBase()}/api/compute/templates`, {
      method: 'POST',
      headers: auth.getHeaders(),
      credentials: 'include',
      body: {
        name: form.name,
        url: form.url,
        zoneId: form.zoneId || undefined,
        hypervisor: form.hypervisor,
        format: form.format,
        osTypeId: form.osTypeId || undefined,
        displayText: form.displayText || form.name,
        passwordEnabled: form.passwordEnabled,
        isPublic: form.isPublic
      }
    })
    registerResult.value = res
    await computeStore.fetchTemplates()
  } catch (e: unknown) {
    registerError.value = (e as { data?: { error?: string } })?.data?.error || (e as Error).message || 'Erro ao registrar template'
  } finally {
    registerLoading.value = false
  }
}

onMounted(() => {
  computeStore.fetchTemplates()
  computeStore.fetchZones()
})
</script>
