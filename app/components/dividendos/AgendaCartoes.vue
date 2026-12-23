<script setup lang="ts">
// C1 (auditoria 17/12): os cartões de um dia da agenda (o que aparece até 800 px). Mesmo
// markup de antes; vive em componente próprio para a AgendaLista hidratar só a forma visível.
import type { DiaAgenda, EventoAgenda } from '~/utils/agendaDividendos'

const props = defineProps<{ dia: DiaAgenda, filtro: string }>()
const visivel = (evento: EventoAgenda) => props.filtro === 'todos' || evento.classe === props.filtro
</script>

<template>
  <ul class="agl__cards">
    <li v-for="(evento, i) in dia.eventos" v-show="visivel(evento)" :key="`${dia.data}-c-${i}`" class="agl__card">
      <div class="agl__card-top">
        <NuAssetLogo :ticker="evento.ticker" :letter="evento.ticker.charAt(0) || '?'" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-gray-3)" :size="32" :radius="10" />
        <NuxtLink v-if="evento.href" :to="evento.href" class="agl__ticker">{{ evento.ticker }}</NuxtLink>
        <span v-else class="agl__ticker">{{ evento.ticker }}</span>
        <span class="agl__valor">{{ evento.valor }}</span>
      </div>
      <p v-if="evento.nome !== evento.ticker" class="agl__nome">{{ evento.nome }}</p>
      <dl class="agl__dl">
        <div><dt>Tipo</dt><dd>{{ evento.tipo }}</dd></div>
        <div><dt>Data com</dt><dd>{{ evento.dataComTexto }}</dd></div>
        <div><dt>Data ex</dt><dd>{{ evento.dataExTexto }}</dd></div>
        <div><dt>Pagamento</dt><dd>{{ evento.pagamentoTexto }}</dd></div>
      </dl>
    </li>
  </ul>
</template>
