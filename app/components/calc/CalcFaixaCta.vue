<script setup lang="ts">
// A navegação secundária fica no Veja também, antes do fecho.
// C1Folha (07/12/2026): o botão principal também aceita `{ label; gesto }`.
// Para o visitante ele abre a folha de conta com o gesto do assunto (o
// 'guardar' guarda a conta que está na tela); quem já tem conta segue para
// `comConta`, o destino de antes.
import type { GestoDaPagina } from '~/composables/useCadastroFolha'

type Chamada = { label: string; to: string } | { label: string; gesto: GestoDaPagina; comConta?: string }

defineProps<{ titulo: string; primario: Chamada }>()
const gestos = useGestoDaPagina()
function clicar(c: Chamada) {
  if ('gesto' in c) void gestos.pedir(c.gesto, c.comConta)
}
</script>

<template>
  <NuFecho :titulo="titulo">
    <NuxtLink v-if="'to' in primario" :to="primario.to">{{ primario.label }} <HomeNovaSeta /></NuxtLink>
    <button v-else type="button" @click="clicar(primario)">{{ primario.label }} <HomeNovaSeta /></button>
  </NuFecho>
</template>
