<script setup lang="ts">
// C1 (auditoria 17/12): a tabela de um dia da agenda (o que aparece acima de 800 px). Mesmo markup de antes.
import type { DiaAgenda, EventoAgenda } from '~/utils/agendaDividendos'

const props = defineProps<{ dia: DiaAgenda, filtro: string }>()
const visivel = (evento: EventoAgenda) => props.filtro === 'todos' || evento.classe === props.filtro
</script>

<template>
  <div class="agl__scroll" tabindex="0" role="region" :aria-label="`Pagamentos em ${dia.titulo}`">
    <table class="agl__table">
      <thead>
        <tr>
          <th scope="col">Ticker</th>
          <th scope="col">Nome</th>
          <th scope="col">Tipo</th>
          <th scope="col">Valor</th>
          <th scope="col">Data com</th>
          <th scope="col">Data ex</th>
          <th scope="col">Pagamento</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(evento, i) in dia.eventos" v-show="visivel(evento)" :key="`${dia.data}-t-${i}`">
          <td>
            <span class="agl__papel">
              <NuAssetLogo :ticker="evento.ticker" :letter="evento.ticker.charAt(0) || '?'" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-gray-3)" :size="26" :radius="8" />
              <NuxtLink v-if="evento.href" :to="evento.href" class="agl__ticker">{{ evento.ticker }}</NuxtLink>
              <span v-else class="agl__ticker">{{ evento.ticker }}</span>
            </span>
          </td>
          <td class="agl__nome-td">{{ evento.nome === evento.ticker ? '' : evento.nome }}</td>
          <td>{{ evento.tipo }}</td>
          <td class="agl__num">{{ evento.valor }}</td>
          <td class="agl__num">{{ evento.dataComTexto }}</td>
          <td>{{ evento.dataExTexto }}</td>
          <td class="agl__num">{{ evento.pagamentoTexto }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
