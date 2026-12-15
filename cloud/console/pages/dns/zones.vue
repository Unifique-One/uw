<template>
  <div class="space-y-6">
    <!-- Hero Banner -->
    <div class="bg-gradient-to-r from-unifique-blue to-blue-800 text-white p-8 rounded-2xl relative overflow-hidden shadow-xl">
      <div class="relative z-10 flex items-center justify-between">
        <div>
          <h3 class="text-2xl font-black uppercase tracking-tighter">Cloud DNS</h3>
          <p class="text-white/60 text-sm max-w-lg mt-2">Gerencie zonas DNS e registros da sua infraestrutura.</p>
        </div>
        <button @click="showCreateModal = true" class="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center space-x-2 transition">
          <UIcon name="i-lucide-plus" class="w-4 h-4" />
          <span>Nova Zona</span>
        </button>
      </div>
      <UIcon name="i-lucide-globe" class="absolute -bottom-10 -right-10 w-64 h-64 text-white/5 pointer-events-none" />
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="card p-4">
        <p class="text-[10px] font-semibold text-slate-400 uppercase mb-1">Total Zonas</p>
        <p class="text-2xl font-bold text-unifique-blue dark:text-unifique-green">{{ dnsStore.zones.length }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-semibold text-slate-400 uppercase mb-1">Nat​ive</p>
        <p class="text-2xl font-bold text-unifique-blue dark:text-unifique-green">{{ zonesByKind('Native') }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-semibold text-slate-400 uppercase mb-1">Master</p>
        <p class="text-2xl font-bold text-unifique-blue dark:text-unifique-green">{{ zonesByKind('Master') }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[10px] font-semibold text-slate-400 uppercase mb-1">DNSSEC</p>
        <p class="text-2xl font-bold text-unifique-blue dark:text-unifique-green">{{ zonesWithDNSSEC }}</p>
      </div>
    </div>

    <!-- Create Zone Modal -->
    <UModal v-model="showCreateModal">
      <div class="p-6 bg-white dark:bg-[#141824]">
        <h3 class="text-lg font-bold text-unifique-blue dark:text-unifique-green mb-4">Nova Zona DNS</h3>
        <form @submit.prevent="handleCreateZone" class="space-y-4">
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Domínio</label>
            <UInput v-model="zoneForm.name" required placeholder="exemplo.com.br" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Tipo</label>
            <USelect v-model="zoneForm.kind" :options="zoneTypes" size="lg" />
          </div>
          <div>
            <label class="block text-[10px] font-semibold text-slate-500 uppercase mb-1.5">Nameservers (separados por vírgula)</label>
            <UInput v-model="zoneForm.nameservers" placeholder="ns1.denck.sbs, ns2.denck.sbs" size="lg" />
          </div>
          <div v-if="zoneForm.kind === 'Slave'" class="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-200">
            Zonas Slave requerem configuração de transferência autorizada.
          </div>
          <div class="flex space-x-3 pt-2">
            <UButton type="submit" class="flex-1 bg-unifique-green hover:bg-[#95ba33] text-unifique-blue font-bold py-2.5" :loading="creating">
              Criar Zona
            </UButton>
            <UButton type="button" color="gray" variant="outline" class="px-6" @click="showCreateModal = false">Cancelar</UButton>
          </div>
        </form>
      </div>
    </UModal>

    <!-- Loading -->
    <div v-if="dnsStore.loading && dnsStore.zones.length === 0" class="card p-12 flex justify-center">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 text-unifique-blue animate-spin" />
    </div>

    <!-- Error -->
    <div v-else-if="dnsStore.error" class="card p-6 text-red-500 text-sm">
      {{ dnsStore.error }}
    </div>

    <!-- Empty State -->
    <div v-else-if="dnsStore.zones.length === 0" class="card p-12 text-center text-slate-400 text-sm">
      <UIcon name="i-lucide-globe" class="w-12 h-12 mx-auto mb-3 opacity-30" />
      <p class="text-base font-bold text-slate-600 dark:text-slate-300 mb-2">Nenhuma zona DNS</p>
      <p class="max-w-md mx-auto">Crie sua primeira zona DNS para começar a gerenciar domínios.</p>
    </div>

    <!-- Zone Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="zone in dnsStore.zones" :key="zone.id" class="card p-5 group hover:border-unifique-blue dark:hover:border-unifique-green transition-all cursor-pointer" @click="viewZone(zone)">
        <div class="flex items-start justify-between mb-4">
          <div class="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-unifique-blue group-hover:bg-unifique-blue group-hover:text-white transition-colors">
            <UIcon name="i-lucide-globe" class="w-5 h-5" />
          </div>
          <div class="flex gap-2">
            <span class="text-[9px] font-semibold px-2 py-1 rounded bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 uppercase">{{ zone.kind }}</span>
            <span v-if="zone.dnssec" class="text-[9px] font-semibold px-2 py-1 rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 uppercase">DNSSEC</span>
          </div>
        </div>
        <h4 class="text-sm font-bold text-unifique-blue dark:text-slate-100 mb-1 truncate">{{ sanitizeName(zone.name) }}</h4>
        <p class="text-[10px] font-mono text-slate-400 dark:text-slate-500 mb-3">Serial: {{ zone.serial }}</p>
        <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
          <span class="text-[10px] font-bold uppercase text-unifique-blue dark:text-unifique-green group-hover:text-unifique-green">Gerenciar →</span>
          <button @click.stop="confirmDeleteZone(zone)" class="p-1 text-slate-400 hover:text-red-500 transition">
            <UIcon name="i-lucide-trash-2" class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDNSStore } from '~/stores/dns'
import { sanitizeName } from '~/composables/useSanitize'

definePageMeta({
  middleware: ['auth'],
  layout: 'console'
})

const dnsStore = useDNSStore()
const projectStore = useProjectStore()
const router = useRouter()

const showCreateModal = ref(false)
const creating = ref(false)
const zoneForm = reactive({ name: '', kind: 'Native', nameservers: '' })
const zoneTypes = [
  { label: 'Native (Autoridade)', value: 'Native' },
  { label: 'Master (Primária)', value: 'Master' },
  { label: 'Slave (Secundária)', value: 'Slave' }
]

const zonesByKind = (kind: string) => dnsStore.zones.filter(z => z.kind === kind).length
const zonesWithDNSSEC = computed(() => dnsStore.zones.filter(z => z.dnssec).length)

async function handleCreateZone() {
  creating.value = true
  try {
    const nsList = zoneForm.nameservers
      ? zoneForm.nameservers.split(',').map(s => s.trim()).filter(Boolean)
      : undefined
    await dnsStore.createZone(zoneForm.name, zoneForm.kind, nsList)
    showCreateModal.value = false
    zoneForm.name = ''
    zoneForm.kind = 'Native'
    zoneForm.nameservers = ''
    await dnsStore.fetchZones()
  } catch (e: any) {
    const toast = useToast()
    toast.add({ title: 'Erro', description: e?.data?.error || e?.message || 'Erro ao criar zona DNS', icon: 'i-lucide-alert-circle', color: 'red' })
  } finally {
    creating.value = false
  }
}

function viewZone(zone: any) {
  const pid = projectStore.currentProject?.id
  if (pid) {
    router.push(`/p/${pid}/dns/zones/${encodeURIComponent(zone.id)}`)
  } else {
    router.push(`/dns/zones/${encodeURIComponent(zone.id)}`)
  }
}

async function confirmDeleteZone(zone: any) {
  const toast = useToast()
  try {
    await dnsStore.deleteZone(zone.id)
    await dnsStore.fetchZones()
    toast.add({ title: 'Zona excluída', description: `Zona "${zone.name}" excluída com sucesso`, icon: 'i-lucide-check-circle', color: 'green' })
  } catch {
    toast.add({ title: 'Erro', description: `Erro ao excluir zona "${zone.name}"`, icon: 'i-lucide-alert-circle', color: 'red' })
  }
}

onMounted(() => {
  dnsStore.fetchZones()
})
</script>
