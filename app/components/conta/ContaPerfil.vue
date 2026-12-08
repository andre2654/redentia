<script setup lang="ts">
// Seção Perfil de /conta (PR1). Nome e telefone editáveis via PUT /auth/profile
// (aceita name + celular direto, sem PIN). E-mail read-only: a troca passa pela
// verificação por código (fluxo separado, fora deste PR). CPF fica de fora: o
// backend não tem (decisão do dono 2026-07-14).
// só o /dev/conta fornece (dados de exemplo para a foto, sem API); em produção é null
import type { MeResponse } from '~/types/auth'
import type { PluggyConnection } from '~/types/pluggy'
import type { McpStatus } from '~/composables/useMcp'
const exemplo = inject<{ me?: MeResponse, conexoes?: PluggyConnection[], mcp?: McpStatus } | null>('conta:exemplo', null)
const { data: me, refresh } = exemplo?.me ? { data: ref<MeResponse | null>(exemplo.me), refresh: async () => {} } : await useMe()
const { authFetch } = useApi()
const { setSession, token } = useAuthState()

const u = computed(() => me.value?.user ?? null)

const form = reactive({ name: '', celular: '' })
const baseline = reactive({ name: '', celular: '' })
watchEffect(() => {
  if (!u.value) return
  const n = u.value.name ?? ''
  const c = (u.value.celular as string | null) ?? ''
  form.name = n
  form.celular = c
  baseline.name = n
  baseline.celular = c
})
const email = computed(() => u.value?.email ?? '')

const dirty = computed(() => form.name.trim() !== baseline.name || form.celular.trim() !== baseline.celular)
const saving = ref(false)
const saved = ref(false)
const errorMsg = ref('')

async function save() {
  if (!dirty.value || saving.value || !u.value) return
  saving.value = true
  saved.value = false
  errorMsg.value = ''

  const body: Record<string, string> = {}
  if (form.name.trim() && form.name.trim() !== baseline.name) body.name = form.name.trim()
  // celular só vai se mudou E não está vazio: mandar '' apagaria o número
  // (coluna unique) por engano — pra remover, seria um fluxo próprio.
  if (form.celular.trim() && form.celular.trim() !== baseline.celular) body.celular = form.celular.trim()
  if (!Object.keys(body).length) { saving.value = false; return }

  try {
    await authFetch('/auth/profile', { method: 'PUT', body })
    await refresh()
    // mantém a saudação global ("Olá, Nome") em sincronia
    if (body.name && token.value) {
      setSession(token.value, { id: Number(u.value.id), name: body.name, email: email.value || undefined })
    }
    saved.value = true
    setTimeout(() => (saved.value = false), 2600)
  }
  catch (e: unknown) {
    const err = e as { data?: { message?: string } }
    errorMsg.value = err?.data?.message || 'Não foi possível salvar agora. Tente de novo.'
  }
  finally {
    saving.value = false
  }
}

// "Última atualização" relativa — client-only pra não divergir na hidratação
// (depende do "agora"). Fica vazia no SSR e aparece após montar.
const updatedLabel = ref('')
onMounted(() => {
  const iso = u.value?.updated_at
  if (iso) updatedLabel.value = relativeTimePt(iso)
})
function relativeTimePt(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const min = Math.floor(Math.max(0, Date.now() - then) / 60000)
  if (min < 1) return 'agora mesmo'
  if (min < 60) return `há ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.floor(h / 24)
  if (d < 30) return `há ${d} ${d === 1 ? 'dia' : 'dias'}`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `há ${mo} ${mo === 1 ? 'mês' : 'meses'}`
  const y = Math.floor(mo / 12)
  return `há ${y} ${y === 1 ? 'ano' : 'anos'}`
}
</script>

<template>
  <ContaSection title="Perfil" subtitle="Seu nome e os contatos por onde a Aportou fala com você.">
    <form class="pf" @submit.prevent="save">
      <div class="pf__grid">
        <ContaField v-model="form.name" label="Nome completo" autocomplete="name" placeholder="Seu nome" />
        <ContaField
          label="E-mail"
          :model-value="email"
          readonly
          hint="Para trocar o e-mail usamos verificação por código."
        />
        <ContaField v-model="form.celular" label="Celular" type="tel" inputmode="tel" autocomplete="tel" placeholder="(11) 90000-0000" hint="É o número dos avisos pelo WhatsApp." />
      </div>

      <p v-if="errorMsg" class="pf__err">{{ errorMsg }}</p>

      <div class="pf__actions">
        <!-- salvar não leva a outro lugar: o carvão sem seta (o azul da página é o do Open Finance) -->
        <NuBotaoSeta class="pf__save" type="submit" variante="carvao" tamanho="m" sem-seta :disabled="!dirty && !saving" :loading="saving">
          {{ saving ? 'Salvando' : saved ? 'Salvo' : 'Salvar alterações' }}
        </NuBotaoSeta>
        <span v-if="updatedLabel" class="pf__meta">Última atualização {{ updatedLabel }}</span>
      </div>
    </form>
  </ContaSection>
</template>

<style scoped>
.pf__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.pf__err { margin: 16px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.pf__actions { display: flex; align-items: center; gap: 12px 18px; flex-wrap: wrap; margin-top: 24px; }
.pf__meta { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }

@media (max-width: 640px) {
  .pf__grid { grid-template-columns: 1fr; }
  .pf__save { width: 100%; }
}
</style>
