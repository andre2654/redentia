<script setup lang="ts">
// SÓ NO DEV (08/12/2026): a /conectar/<token> (o link de conexão do WhatsApp) num estado de exemplo,
// sem backend e sem widget, para ver e fotografar cada estado:
//   /dev/conectar?estado=carregando|pronto|reconectar|abrindo|sucesso|vencido|sem-assinatura|indisponivel
// A página é a mesma (pages/conectar/[token].vue montada como componente); ela lê o exemplo que esta
// fornece (`provide('conectar:exemplo')`). O botão aqui não abre banco nenhum: finge o widget e conclui.
// Fora do `nuxi dev` a rota nem existe (pages/dev/ sai no pages:extend).
import Conectar from '~/pages/conectar/[token].vue'
import { ESTADOS_DO_LINK_DE_DEV, type EstadoDeDev } from '~/utils/conexaoPorLink'

definePageMeta({
  layout: false,
  rodape: false,
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})

const route = useRoute()
const lido = (): EstadoDeDev => {
  const e = String(route.query.estado ?? 'reconectar')
  return (ESTADOS_DO_LINK_DE_DEV as readonly string[]).includes(e) ? (e as EstadoDeDev) : 'reconectar'
}
const exemplo = reactive({ estado: lido() })
watch(() => route.query.estado, () => { exemplo.estado = lido() })
provide('conectar:exemplo', exemplo)
</script>

<template>
  <Conectar :key="String(route.query.estado ?? '')" />
</template>
