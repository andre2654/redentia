<script setup lang="ts">
// "Quando paga, papel por papel" (D1Dividendos, 07/12/2026): seis cartões,
// cada um abre a página de proventos do papel. No computador, grade de três;
// no celular (D1Dividendos_cel), uma lista num cartão só, com o dia e o
// valor à direita. Os papéis vêm do servidor (destaquesDoMes).
import type { EventoAgenda } from '~/utils/agendaDividendos'
import { porUnidade } from '~/utils/agendaDividendos'
import { diaDeMes, diaMesAgenda, diaMesCurto } from '~/utils/agendaVisual'

defineProps<{ itens: EventoAgenda[], nome: string }>()

function detalhe(e: EventoAgenda): string {
  const tipo = e.tipo === 'JCP' ? ', JCP' : ''
  return `${e.valor} por ${porUnidade(e.classe)}${tipo}${e.dataCom ? ` · data com ${diaMesAgenda(e.dataCom)}` : ''}`
}
</script>

<template>
  <section v-if="itens.length" class="agq" aria-labelledby="agq-titulo">
    <h2 id="agq-titulo" class="agq__h2">Quando paga, papel por papel</h2>
    <p class="agq__lead">Alguns pagamentos de {{ nome }}. Cada cartão abre o histórico de proventos do papel.</p>
    <ul class="agq__grade">
      <li v-for="e in itens" :key="e.ticker">
        <NuxtLink :to="e.href!" class="agq__cartao">
          <span class="agq__papel">
            <NuAssetLogo :ticker="e.ticker" :letter="e.ticker.slice(0, 4)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="36" :radius="10" decorativo />
            <span class="agq__nomes">
              <span class="agq__ticker">{{ e.ticker }}</span>
              <span class="agq__nome">{{ e.nome }}</span>
            </span>
          </span>
          <span class="agq__quando">
            <span class="agq__rot">Paga em</span>
            <span class="agq__dia">{{ diaDeMes(e.pagamento) }}</span>
            <span class="agq__det">{{ detalhe(e) }}</span>
          </span>
          <span class="agq__cel" aria-hidden="true">
            <span class="agq__cel-dia">{{ diaMesCurto(e.pagamento) }}</span>
            <span class="agq__cel-valor">{{ e.valor }}</span>
          </span>
          <span class="agq__ir">
            <span>Proventos de {{ e.classe === 'acao' ? e.nome : e.ticker }}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
          </span>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.agq__h2 { margin: 0; font-size: 26px; font-weight: var(--nu-w-medio); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.agq__lead { margin: 12px 0 0; max-width: 720px; font-size: 17px; line-height: 1.6; color: var(--nu-gray-3); }
.agq__grade { list-style: none; margin: 24px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
.agq__grade li { min-width: 0; display: flex; }
.agq__cartao {
  flex: 1; display: flex; flex-direction: column; min-width: 0; padding: 20px 22px 18px; border-radius: 20px;
  background: var(--nu-white); color: var(--nu-ink); text-decoration: none;
  box-shadow: var(--nu-cartao-sombra, 0 0 0 1px rgba(17, 24, 39, .06), 0 12px 32px -18px rgba(12, 21, 36, .18));
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.agq__cartao:hover { transform: translateY(-2px); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 18px 36px -18px rgba(12, 21, 36, .26); }
.agq__cartao:active { transform: scale(.99); }
.agq__cartao:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.agq__papel { display: flex; align-items: center; gap: 12px; min-width: 0; }
.agq__nomes { display: flex; flex-direction: column; line-height: 1.3; min-width: 0; }
.agq__ticker { font-size: 15px; font-weight: var(--nu-w-forte); }
.agq__nome { font-size: 13.5px; color: var(--nu-gray-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.agq__quando { display: flex; flex-direction: column; margin-top: 18px; }
.agq__rot { font-size: 13px; color: var(--nu-gray-3); }
.agq__dia { margin-top: 2px; font-size: 22px; font-weight: var(--nu-w-medio); letter-spacing: -0.025em; }
.agq__det { margin-top: 4px; font-size: 14px; color: var(--nu-gray-3); font-variant-numeric: tabular-nums; }
.agq__cel { display: none; }
.agq__ir {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 14px;
  border-top: 1px solid var(--nu-band); font-size: 14px; font-weight: var(--nu-w-forte);
}
.agq__quando + .agq__cel + .agq__ir { margin-top: 16px; }
.agq__ir svg { flex: none; color: var(--nu-placeholder); transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.agq__cartao:hover .agq__ir svg { transform: translateX(2px); color: var(--nu-ink); }

@media (max-width: 1023px) {
  .agq__h2 { font-size: 22px; }
  .agq__lead { font-size: 16px; }
  .agq__grade {
    grid-template-columns: minmax(0, 1fr); gap: 0; margin-top: 18px; padding: 0 16px; border-radius: 20px; background: var(--nu-white);
    box-shadow: var(--nu-cartao-sombra, 0 0 0 1px rgba(17, 24, 39, .06), 0 12px 32px -18px rgba(12, 21, 36, .18));
  }
  .agq__grade li + li { border-top: 1px solid var(--nu-band); }
  .agq__cartao { flex-direction: row; align-items: center; gap: 12px; min-height: 72px; padding: 12px 0; border-radius: 0; background: none; box-shadow: none; }
  .agq__cartao:hover { transform: none; box-shadow: none; }
  .agq__papel { flex: 1; }
  .agq__quando { display: none; }
  .agq__cel { display: flex; flex-direction: column; align-items: flex-end; flex: none; line-height: 1.3; }
  .agq__cel-dia { font-size: 15px; font-weight: var(--nu-w-forte); }
  .agq__cel-valor { font-size: 13px; color: var(--nu-gray-3); }
  .agq__ir { margin: 0 !important; padding: 0; border: 0; }
  .agq__ir span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); }
}
@media (prefers-reduced-motion: reduce) {
  .agq__cartao, .agq__ir svg { transition: none; }
  .agq__cartao:hover, .agq__cartao:hover .agq__ir svg { transform: none; }
}
</style>
