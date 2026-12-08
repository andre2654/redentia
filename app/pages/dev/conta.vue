<script setup lang="ts">
// SÓ NO DEV (08/12/2026, segunda passada): a /conta inteira com dados de
// exemplo, sem sessão e sem chamar a API, para a foto do antes e do depois.
// A /conta de verdade pede um token (middleware) e cada seção busca o próprio
// dado (/auth/me, /pluggy/connections, /me/mcp); aqui a página é a mesma
// (pages/conta.vue montada como componente) e as seções leem o exemplo que
// esta página fornece (`provide('conta:exemplo')`). Sem o provide (produção),
// nada muda. Com ?dev-assinante=1 a seção Assinatura e os avisos da carteira
// aparecem como para quem assina.
// ?conexoes=0 mostra o Open Finance vazio; ?mcp=0 mostra o MCP sem chave.
// Fora do `nuxi dev` a rota nem existe (pages/dev/ sai no pages:extend).
import type { PluggyConnection } from '~/types/pluggy'
import type { McpStatus } from '~/composables/useMcp'
import Conta from '~/pages/conta.vue'

definePageMeta({
  rodape: 'enxuto',
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Conta (dev)', robots: 'noindex, nofollow' })

const route = useRoute()
const agora = Date.now()
const conexoes: PluggyConnection[] = route.query.conexoes === '0' ? [] : [
  { id: 1, item_id: 'a', connector_id: 1, institution_name: 'XP Investimentos', institution_logo: null, institution_type: 'INVESTMENT', status: 'UPDATED', last_status_detail: null, last_synced_at: new Date(agora - 2 * 3600e3).toISOString(), accounts_count: 1, positions_count: 14, total_balance: 182340.55, bank_balance: 0, positions_value: 182340.55 },
  { id: 2, item_id: 'b', connector_id: 2, institution_name: 'Itaú', institution_logo: null, institution_type: 'BOTH', status: 'LOGIN_ERROR', last_status_detail: null, last_synced_at: new Date(agora - 3 * 86400e3).toISOString(), accounts_count: 2, positions_count: 5, total_balance: 61210.1, bank_balance: 4210.1, positions_value: 57000 },
  { id: 3, item_id: 'c', connector_id: 3, institution_name: 'Nubank', institution_logo: null, institution_type: 'BANK', status: 'UPDATING', last_status_detail: null, last_synced_at: new Date(agora - 20 * 60e3).toISOString(), accounts_count: 1, positions_count: 3, total_balance: 35884.94, bank_balance: 35884.94, positions_value: 0 },
]
const mcp: McpStatus = route.query.mcp === '0'
  ? { has_key: false, enabled: false, permissions: { carteira: true, mercado: true, teses: true, news: true }, key_masked: null, last_used_at: null }
  : { has_key: true, enabled: true, permissions: { carteira: true, mercado: true, teses: false, news: true, cenarios: false }, key_masked: 'apt_live_••••••••••••••••7f3a', last_used_at: new Date(agora - 5 * 3600e3).toISOString(), created_at: '2026-11-12T10:00:00Z' }

provide('conta:exemplo', {
  me: { user: { id: 1, name: 'André Saraiva', email: 'andre@exemplo.com.br', celular: '+5511987654321', created_at: '2026-07-01T10:00:00Z', email_verified: true } },
  conexoes,
  mcp,
})
// os avisos da carteira (o estado que o usePreferenciasDaCarteira divide com a /avisos), já lidos
useState('carteira:prefs:estado').value = 'pronto'
useState('carteira:prefs:whatsapp').value = true
useState('carteira:prefs').value = { carteira_semana: { email: true, whatsapp: true }, carteira_proventos_mes: { email: false, whatsapp: true }, carteira_provento_pago: { email: true, whatsapp: false }, carteira_relatorio: { email: true, whatsapp: false } }
</script>

<template>
  <Conta />
</template>
