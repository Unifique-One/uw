<template>
  <div class="space-y-6">
    <!-- Tabs following Hetzner Cloud pattern -->
    <div class="flex border-b border-slate-200 dark:border-slate-800">
      <button v-for="tab in tabs" :key="tab.key" @click="activeTab = tab.key" :class="[
        'px-6 py-3 text-xs font-bold uppercase tracking-wider transition border-b-2 -mb-px',
        activeTab === tab.key
          ? 'text-unifique-green border-unifique-green'
          : 'text-slate-400 border-transparent hover:text-slate-600 dark:hover:text-slate-300'
      ]">
        <div class="flex items-center gap-2">
          <UIcon :name="tab.icon" class="w-3.5 h-3.5" />
          {{ tab.label }}
        </div>
      </button>
    </div>

    <!-- Block Storage: Volumes -->
    <template v-if="activeTab === 'volumes'">
      <div class="flex justify-between items-center mb-6">
        <div>
          <h3 class="text-lg font-black text-unifique-blue dark:text-unifique-green">Volumes (Block Storage)</h3>
          <p class="text-xs text-slate-400">{{ volumes.length }} volumes · {{ totalVolumeSize }} GB no total</p>
        </div>
        <button @click="showCreateVolumeModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Novo Volume</span>
        </button>
      </div>

      <div v-if="storageStore.loading && volumes.length === 0" class="card p-12 flex justify-center">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="volumes.length === 0" class="card p-12 text-center text-slate-400 text-sm">
        <UIcon name="i-lucide-hard-drive" class="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p>Nenhum volume encontrado.</p>
        <button @click="showCreateVolumeModal = true" class="text-unifique-blue hover:text-unifique-green font-bold mt-2 text-xs">Criar volume</button>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div v-for="volume in volumes" :key="volume.id" class="card p-6 group hover:border-unifique-blue transition-all">
          <div class="flex justify-between items-start mb-6">
            <div class="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-unifique-blue group-hover:bg-unifique-blue group-hover:text-white transition-colors">
              <UIcon name="i-lucide-hard-drive" class="w-6 h-6" />
            </div>
            <span :class="['status-badge', volume.state === 'InUse' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-400 dark:bg-slate-800']">
              {{ volume.state }}
            </span>
          </div>
          <h4 class="text-lg font-black text-unifique-blue dark:text-slate-100 mb-1">{{ sanitizeName(volume.name) }}</h4>
          <p class="text-[10px] font-mono text-slate-400 mb-4">{{ volume.id.slice(0, 12) }}...</p>
          <div class="space-y-3 mb-6">
            <div class="flex justify-between text-xs">
              <span class="text-slate-500 font-bold">Tamanho</span>
              <span class="font-black text-unifique-blue dark:text-unifique-green">{{ volume.size }} GB</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-slate-500 font-bold">Tipo</span>
              <span class="font-bold text-slate-700 dark:text-slate-300">{{ volume.type }}</span>
            </div>
            <div v-if="volume.vmName" class="flex justify-between text-xs">
              <span class="text-slate-500 font-bold">Anexado a</span>
              <span class="font-bold text-slate-700 dark:text-slate-300">{{ sanitizeName(volume.vmName) }}</span>
            </div>
          </div>
          <div class="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
            <button class="text-[10px] font-black uppercase text-unifique-blue hover:text-unifique-green transition">
              {{ volume.state === 'InUse' ? 'Detach' : 'Attach' }}
            </button>
            <div class="flex space-x-2">
              <button class="p-1.5 text-slate-400 hover:text-unifique-blue transition">
                <UIcon name="i-lucide-copy" class="w-3.5 h-3.5" />
              </button>
              <button class="p-1.5 text-slate-400 hover:text-red-500 transition">
                <UIcon name="i-lucide-trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <UModal v-model="showCreateVolumeModal">
        <div class="p-6 bg-white dark:bg-[#141824]">
          <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Novo Volume</h3>
          <form @submit.prevent="handleCreateVolume" class="space-y-4">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome</label>
              <UInput v-model="volumeForm.name" required placeholder="meu-volume" size="lg" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Disk Offering</label>
              <USelect v-model="volumeForm.diskOfferingId" :options="diskOfferingOptions" size="lg" />
            </div>
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Zona</label>
              <USelect v-model="volumeForm.zoneId" :options="zoneOptions" size="lg" />
            </div>
            <div class="flex space-x-3 pt-2">
              <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creatingVolume">
                Criar Volume
              </UButton>
              <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateVolumeModal = false">Cancelar</UButton>
            </div>
          </form>
        </div>
      </UModal>
    </template>

    <!-- Object Storage: Buckets -->
    <template v-if="activeTab === 'buckets'">
      <!-- Banner -->
      <div class="bg-unifique-blue text-white p-8 rounded-2xl relative overflow-hidden shadow-xl">
        <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 class="text-2xl font-black uppercase tracking-tighter">Object Storage (S3 API)</h3>
            <p class="text-white/60 text-sm max-w-lg mt-2">Integrado ao Cluster de Storage da Unifique com durabilidade de 99.9999999%.</p>
          </div>
          <div class="flex flex-col items-end">
            <span class="text-[10px] font-bold text-unifique-green uppercase tracking-widest mb-1">Global Endpoint</span>
            <span class="text-lg font-mono font-bold">s3-br-sc.unifique.cloud</span>
          </div>
        </div>
        <UIcon name="i-lucide-box" class="absolute -bottom-10 -right-10 w-64 h-64 text-white/5 pointer-events-none" />
      </div>

      <div class="flex justify-between items-center my-6">
        <div>
          <span class="text-xs text-slate-400">{{ buckets.length }} buckets · {{ totalS3Size }} GB utilizados</span>
        </div>
        <button @click="showCreateBucketModal = true" class="btn-primary px-4 py-2 rounded-lg text-xs flex items-center space-x-2">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Novo Bucket</span>
        </button>
      </div>

      <div v-if="storageStore.loading && buckets.length === 0" class="card p-12 flex justify-center">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
      </div>

      <div v-else-if="buckets.length === 0" class="card p-12 text-center text-slate-400 text-sm">
        <UIcon name="i-lucide-package" class="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p>Nenhum bucket S3 encontrado.</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div v-for="bucket in buckets" :key="bucket.name" class="card group hover:border-unifique-green transition-all">
          <div class="p-6">
            <div class="flex justify-between items-start mb-6">
              <div class="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-unifique-blue group-hover:bg-unifique-green group-hover:text-white transition-colors">
                <UIcon name="i-lucide-folder-key" class="w-6 h-6" />
              </div>
              <div class="text-right">
                <span class="api-tag">Buckets S3</span>
                <p class="text-[9px] font-bold text-slate-400 mt-1">{{ sanitizeName(bucket.region || bucket.zone) }}</p>
              </div>
            </div>
            <h4 class="text-lg font-black text-unifique-blue dark:text-slate-100 truncate mb-1">{{ sanitizeName(bucket.name) }}</h4>
            <div class="flex items-center space-x-4 mt-4">
              <div class="flex flex-col">
                <span class="text-[10px] font-bold text-slate-400 uppercase">Arquivos</span>
                <span class="text-sm font-black text-unifique-blue dark:text-unifique-green">{{ bucket.objects }}</span>
              </div>
              <div class="w-px h-6 bg-slate-100 dark:bg-slate-800"></div>
              <div class="flex flex-col">
                <span class="text-[10px] font-bold text-slate-400 uppercase">Espaço</span>
                <span class="text-sm font-black text-unifique-blue dark:text-unifique-green">{{ bucket.size }} GB</span>
              </div>
            </div>
          </div>
          <div class="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 rounded-b-xl flex justify-between items-center">
            <button @click="handleManageBucket(bucket)" class="text-[10px] font-black uppercase text-unifique-blue hover:text-unifique-green transition">Gerenciar</button>
            <div class="flex space-x-2">
              <button @click="handleBucketSettings(bucket)" class="p-1.5 text-slate-400 hover:text-unifique-blue transition">
                <UIcon name="i-lucide-settings" class="w-3.5 h-3.5" />
              </button>
              <button @click="handleDeleteBucket(bucket)" class="p-1.5 text-slate-400 hover:text-red-500 transition">
                <UIcon name="i-lucide-trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <UModal v-model="showCreateBucketModal">
        <div class="p-6 bg-white dark:bg-[#141824]">
          <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Novo Bucket S3</h3>
          <form @submit.prevent="handleCreateBucket" class="space-y-4">
            <div>
              <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nome do Bucket</label>
              <UInput v-model="bucketForm.name" required placeholder="meu-bucket" size="lg" />
            </div>
            <div class="flex space-x-3 pt-2">
              <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creatingBucket">
                Criar Bucket
              </UButton>
              <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateBucketModal = false">Cancelar</UButton>
            </div>
          </form>
        </div>
      </UModal>
    </template>

    <!-- File Storage: NFS Shares -->
    <template v-if="activeTab === 'files'">
      <div class="bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-900 dark:to-slate-900/50 p-8 rounded-2xl relative overflow-hidden shadow-xl border border-slate-200 dark:border-slate-800">
        <div class="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 class="text-2xl font-black uppercase tracking-tighter">File Storage (NFS)</h3>
            <p class="text-slate-400 text-sm max-w-lg mt-2">Armazenamento de arquivos compartilhados via NFS com alta disponibilidade.</p>
          </div>
          <div class="flex flex-col items-end">
            <span class="text-[10px] font-bold text-unifique-green uppercase tracking-widest mb-1">NFS Endpoint</span>
            <span class="text-lg font-mono font-bold text-slate-500">nfs-br-sc.unifique.cloud</span>
          </div>
        </div>
        <UIcon name="i-lucide-folder-tree" class="absolute -bottom-10 -right-10 w-64 h-64 text-slate-200 dark:text-slate-800 pointer-events-none" />
      </div>

      <div class="card p-12 text-center text-slate-400 text-sm">
        <UIcon name="i-lucide-folder-tree" class="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p class="text-base font-bold text-slate-500 dark:text-slate-300">File Storage (NFS) — Em Breve</p>
        <p class="text-xs mt-1">O serviço de File Storage estará disponível em breve para armazenamento de arquivos compartilhados.</p>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useStorageStore } from '~/stores/storage'
import { useComputeStore } from '~/stores/compute'
import { useAuthStore } from '~/stores/auth'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const storageStore = useStorageStore()
const computeStore = useComputeStore()

const tabs = [
  { key: 'volumes', label: 'Volumes', icon: 'i-lucide-hard-drive' },
  { key: 'buckets', label: 'Object Storage', icon: 'i-lucide-box' },
  { key: 'files', label: 'File Storage', icon: 'i-lucide-folder-tree' }
]

const activeTab = ref('volumes')

// Volumes
const volumes = computed(() => storageStore.volumes)
const diskOfferings = computed(() => computeStore.diskOfferings || [])
const zones = computed(() => computeStore.zones)

const totalVolumeSize = computed(() => volumes.value.reduce((acc, v) => acc + v.size, 0))

const diskOfferingOptions = computed(() => [
  { label: 'Selecione...', value: '' },
  ...diskOfferings.value.map((d: { id: string; name: string; diskSize: number }) => ({
    label: `${d.name} (${d.diskSize} GB)`,
    value: d.id
  }))
])

const zoneOptions = computed(() => [
  { label: 'Selecione...', value: '' },
  ...zones.value.map((z: { id: string; name: string }) => ({ label: z.name, value: z.id }))
])

const showCreateVolumeModal = ref(false)
const creatingVolume = ref(false)
const volumeForm = reactive({
  name: '',
  size: 10,
  diskOfferingId: '',
  zoneId: ''
})

async function handleCreateVolume() {
  creatingVolume.value = true
  try {
    await storageStore.createVolume(volumeForm.name, volumeForm.diskOfferingId, volumeForm.zoneId)
    showCreateVolumeModal.value = false
    volumeForm.name = ''
    volumeForm.diskOfferingId = ''
    volumeForm.zoneId = ''
    await storageStore.fetchVolumes()
  } catch {
    const toast = useToast()
    toast.add({ title: 'Erro', description: 'Erro ao criar volume', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creatingVolume.value = false
  }
}

// Buckets
const buckets = computed(() => storageStore.buckets)
const totalS3Size = computed(() => buckets.value.reduce((acc, b) => acc + b.size, 0))

const showCreateBucketModal = ref(false)
const creatingBucket = ref(false)
const bucketForm = reactive({ name: '' })

async function handleCreateBucket() {
  if (!bucketForm.name) return
  creatingBucket.value = true
  try {
    const auth = useAuthStore()
    await $fetch(`${storageStore.getApiBase()}/api/storage/buckets`, {
      method: 'POST',
      headers: auth.getHeaders(),
      credentials: 'include',
      body: { name: bucketForm.name }
    })
    showCreateBucketModal.value = false
    bucketForm.name = ''
    await storageStore.fetchBuckets()
    const toast = useToast()
    toast.add({ title: 'Bucket criado', description: `Bucket "${bucketForm.name}" criado com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    const toast = useToast()
    toast.add({ title: 'Erro', description: 'Erro ao criar bucket', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creatingBucket.value = false
  }
}

const handleManageBucket = (bucket: any) => {
  const toast = useToast()
  toast.add({ title: 'Gerenciar Bucket', description: bucket.name, icon: 'i-lucide-clock', color: 'blue' })
}

const handleBucketSettings = (bucket: any) => {
  const toast = useToast()
  toast.add({ title: 'Configurações', description: `Configurações do bucket "${bucket.name}" - Em breve`, icon: 'i-lucide-clock', color: 'blue' })
}

const handleDeleteBucket = (bucket: any) => {
  const toast = useToast()
  toast.add({ title: 'Excluir Bucket', description: 'Funcionalidade em desenvolvimento', icon: 'i-lucide-clock', color: 'blue' })
}

onMounted(() => {
  storageStore.fetchVolumes()
  storageStore.fetchBuckets()
  computeStore.fetchOfferings()
  computeStore.fetchZones()
  computeStore.fetchDiskOfferings?.()
})
</script>
