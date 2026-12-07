<script setup lang="ts">
// "Data com, data ex e pagamento" (D1Dividendos, 07/12/2026): as três datas
// explicadas e, ao lado, um provento de verdade do mês com as três no trilho
// (a Petrobras quando ela paga no mês; senão a ação mais negociada da agenda).
// A conta das 100 ações é o valor do aviso × 100, bruto. "Data com" e
// "Data ex" levam ao verbete do glossário (os links da página antiga).
import type { EventoAgenda } from '~/utils/agendaDividendos'
import { porUnidade } from '~/utils/agendaDividendos'
import { diaMesAgenda, diaMesCurto } from '~/utils/agendaVisual'

const props = defineProps<{ exemplo: EventoAgenda | null }>()

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const unidade = computed(() => (props.exemplo ? porUnidade(props.exemplo.classe) : 'ação'))
const plural = computed(() => ({ 'ação': 'ações', 'cota': 'cotas', 'BDR': 'BDRs' } as Record<string, string>)[unidade.value] ?? 'ações')
const temJcp = computed(() => /JCP/i.test(props.exemplo?.tipo ?? ''))
const conta = computed(() => {
  const e = props.exemplo
  if (!e?.dataCom) return ''
  const valor = brl.format(Math.round(e.rate * 100 * 100) / 100)
  return `Quem tinha 100 ${plural.value} no fechamento de ${diaMesAgenda(e.dataCom)} recebe ${valor} em ${diaMesAgenda(e.pagamento)}, ${temJcp.value ? 'antes do imposto da parte em JCP' : 'pelo valor bruto do aviso'}.`
})
</script>

<template>
  <section class="agds" aria-labelledby="agds-titulo">
    <div class="agds__texto">
      <h2 id="agds-titulo" class="agds__h2">Data com, data ex e pagamento</h2>
      <p class="agds__lead">A agenda lista cada provento pelo dia em que o dinheiro cai na conta. O aviso da B3 traz mais duas datas, e são elas que dizem quem recebe.</p>
      <dl class="agds__dl">
        <div>
          <dt><NuxtLink to="/glossario/data-com">Data com</NuxtLink></dt>
          <dd>O último pregão em que ter o papel dá direito ao provento. Quem compra até o fechamento desse dia entra na lista.</dd>
        </div>
        <div>
          <dt><NuxtLink to="/glossario/data-ex">Data ex</NuxtLink></dt>
          <dd>O pregão seguinte. Quem compra a partir dele não recebe esse provento, e o preço de referência abre descontado do valor.</dd>
        </div>
        <div>
          <dt>Pagamento</dt>
          <dd>O dia em que o valor cai na conta da corretora. Pode vir meses depois da data com.</dd>
        </div>
      </dl>
    </div>

    <figure v-if="exemplo && exemplo.dataCom" class="agds__fig">
      <div class="agds__papel">
        <NuAssetLogo :ticker="exemplo.ticker" :letter="exemplo.ticker.slice(0, 4)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="40" :radius="11" decorativo />
        <span class="agds__nomes">
          <span class="agds__nome">{{ exemplo.nome }} · {{ exemplo.ticker }}</span>
          <span class="agds__tipo">{{ exemplo.tipo }}</span>
        </span>
        <span class="agds__valor-cel">{{ exemplo.valor }}</span>
      </div>
      <p class="agds__valor">{{ exemplo.valor }}<span> por {{ unidade }}</span></p>
      <div class="agds__trilho">
        <span class="agds__fio" aria-hidden="true" />
        <ol class="agds__marcos">
          <li><span class="agds__ponto" aria-hidden="true" /><span class="agds__rot">Data com</span><span class="agds__dia">{{ diaMesCurto(exemplo.dataCom) }}</span></li>
          <li><span class="agds__ponto agds__ponto--vazio" aria-hidden="true" /><span class="agds__rot">Data ex</span><span class="agds__dia">{{ exemplo.dataEx ? diaMesCurto(exemplo.dataEx) : 'pregão seguinte' }}</span></li>
          <li><span class="agds__ponto" aria-hidden="true" /><span class="agds__rot">Pagamento</span><span class="agds__dia">{{ diaMesCurto(exemplo.pagamento) }}</span></li>
        </ol>
      </div>
      <figcaption class="agds__conta">{{ conta }}</figcaption>
      <NuxtLink v-if="exemplo.href" :to="exemplo.href" class="agds__link">
        Todos os proventos {{ exemplo.ticker === 'PETR4' ? 'da Petrobras' : `de ${exemplo.ticker}` }}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
      </NuxtLink>
    </figure>
  </section>
</template>

<style scoped>
.agds { display: grid; grid-template-columns: minmax(0, 1fr) 452px; gap: 64px; align-items: start; }
.agds__texto { max-width: 580px; }
.agds__h2 { margin: 0; font-size: 26px; font-weight: var(--nu-w-medio); letter-spacing: -0.03em; line-height: 1.2; color: var(--nu-ink); }
.agds__lead { margin: 12px 0 0; font-size: 17px; line-height: 1.6; color: var(--nu-gray-3); }
.agds__dl { margin: 26px 0 0; display: flex; flex-direction: column; gap: 18px; }
.agds__dl dt { font-size: 16px; font-weight: var(--nu-w-forte); color: var(--nu-ink); }
.agds__dl dt a { color: inherit; text-decoration: none; border-radius: 4px; }
.agds__dl dt a:hover { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: .15em; }
.agds__dl dt a:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.agds__dl dd { margin: 4px 0 0; font-size: 16px; line-height: 1.6; color: var(--nu-gray-3); }

.agds__fig {
  margin: 6px 0 0; padding: 26px 28px 24px; background: var(--nu-white); border-radius: var(--nu-r-cartao-m, 24px);
  box-shadow: var(--nu-cartao-sombra, 0 0 0 1px rgba(17, 24, 39, .06), 0 12px 32px -18px rgba(12, 21, 36, .18));
}
.agds__papel { display: flex; align-items: center; gap: 12px; }
.agds__nomes { display: flex; flex-direction: column; line-height: 1.3; min-width: 0; }
.agds__nome { font-size: 16px; font-weight: var(--nu-w-forte); }
.agds__tipo { font-size: 13.5px; color: var(--nu-gray-3); }
.agds__valor-cel { display: none; }
.agds__valor { margin: 22px 0 0; font-size: 34px; font-weight: var(--nu-w-medio); letter-spacing: -0.035em; line-height: 1; font-variant-numeric: tabular-nums; }
.agds__valor span { font-size: 16px; letter-spacing: 0; color: var(--nu-gray-3); }
.agds__trilho { position: relative; margin-top: 26px; }
.agds__fio { position: absolute; left: 7px; right: 7px; top: 6px; height: 2px; background: var(--nu-cream-line); }
.agds__marcos { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.agds__marcos li { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.agds__ponto { position: relative; z-index: 1; width: 14px; height: 14px; margin-bottom: 8px; border-radius: 999px; background: var(--nu-ink); }
.agds__ponto--vazio { background: var(--nu-white); border: 2px solid var(--nu-ink); box-sizing: border-box; }
.agds__rot { font-size: 13px; color: var(--nu-gray-3); }
.agds__dia { font-size: 17px; font-weight: var(--nu-w-forte); letter-spacing: -0.01em; }
.agds__conta { margin: 22px 0 0; padding-top: 18px; border-top: 1px solid var(--nu-band); font-size: 15px; line-height: 1.55; color: var(--nu-gray-3); }
.agds__link {
  display: inline-flex; align-items: center; gap: 2px; margin-top: 14px; font-size: 14px; font-weight: var(--nu-w-forte);
  color: var(--nu-ink); text-decoration: none; border-radius: 6px;
}
.agds__link:hover { color: var(--nu-blue-text); }
.agds__link:hover svg { transform: translateX(2px); }
.agds__link svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.agds__link:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

@media (max-width: 1023px) {
  .agds { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .agds__h2 { font-size: 22px; }
  .agds__lead { font-size: 16px; }
  .agds__dl { margin-top: 20px; gap: 14px; }
  .agds__dl dt, .agds__dl dd { font-size: 15px; }
  .agds__fig { margin: 0; padding: 20px 18px 18px; border-radius: 20px; }
  .agds__valor-cel { display: block; margin-left: auto; font-size: 20px; font-weight: var(--nu-w-medio); letter-spacing: -0.03em; white-space: nowrap; }
  .agds__valor { display: none; }
  .agds__trilho { margin-top: 20px; }
  .agds__dia { font-size: 15.5px; }
  .agds__conta { font-size: 14px; }
}
@media (prefers-reduced-motion: reduce) { .agds__link svg { transition: none; } }
</style>
