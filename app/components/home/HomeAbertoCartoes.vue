<script setup lang="ts">
// Os quatro cartões do Início aberto (ZHomeVisitante, 07/12/2026): as portas do
// site que trazem gente, cada uma já com o dado de verdade (n_num_home).
//  - Calculadoras: "Quanto pagar por uma ação?" com a conta de preço teto da
//    PETR4 já feita (a média dos métodos com número, a mesma da página
//    /calculadora/preco-teto/PETR4, usePrecoTetoTickerOpcional) e a distância
//    da cotação até ela. É o primeiro e o maior cartão: a calculadora de preço
//    teto é a entrada de 46% dos cadastros;
//  - Proventos: "Quem paga esta semana", os pagamentos anunciados da agenda
//    (useProventosDaSemana): o total da semana e três linhas, uma por dia;
//  - Rankings: "Quem mais paga proventos", o topo do ranking de dividend yield
//    (o mesmo pedido da página do ranking, então o 1º daqui é o 1º de lá), com a
//    barra proporcional ao 1º;
//  - o filme, tocando sem som (HomeFilmeCartao).
// Tudo sai no HTML do servidor (é texto que o Google lê). O dado que não veio
// some com o cartão, nunca vira zero. Sem recomendação: a distância até o preço
// teto é fato da conta, não um "compre".
import { RANKINGS } from '~/content/rankings/registry'
import { RANKING_COLUMNS, rankingName, rankingTable, rankingTicker } from '~/utils/rankings'
import { nomeDaEmpresa } from '~/utils/nomeB3'
import { reais } from '~/utils/moldura'

const TICKER = 'PETR4'
const [teto, semana, ranking] = await Promise.all([
  usePrecoTetoTickerOpcional(TICKER),
  useProventosDaSemana(),
  useAsyncData('inicio:ranking-dy', async () => {
    const meta = RANKINGS['maiores-dividend-yield']
    if (!meta) return null
    try {
      const resp = await fetchRanking(meta.endpoint, rankingFetchParams(meta, 'todos'))
      const col = RANKING_COLUMNS[meta.primaryMetric]
      const vistas = new Set<string>()
      // o nome vem da B3 com um espaço só ("GRENDENE ON NM"): o nomeDaEmpresa separa por dois
      const CLASSE = /\s+(?=(?:ON|PN|PNA|PNB|UNT|UNIT|NM|N1|N2|EJ|ED|EDJ|ES)\b)/
      const linhas = rankingTable(resp.data ?? [], meta.columns, meta.primaryMetric, 50).rows
        .filter((row) => col.raw(row) != null)
        .map((row) => ({ ticker: rankingTicker(row), nome: nomeDaEmpresa(rankingName(row).replace(CLASSE, '  ')), valor: col.raw(row)!, texto: col.format(row) }))
        // uma linha por empresa (a ON e a PN não ocupam duas das três)
        .filter((l) => (vistas.has(l.nome) ? false : (vistas.add(l.nome), true)))
        .slice(0, 3)
      return linhas.length ? linhas : null
    } catch {
      return null
    }
  }),
])
const dy = computed(() => ranking.data.value ?? null)
const maiorDy = computed(() => Math.max(...(dy.value ?? []).map((l) => l.valor), 0.0001))
const totalDeRankings = Object.keys(RANKINGS).length
const TOTAL_DE_CALCULADORAS = 9

const nf1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
/** a cotação contra a média dos métodos: "Hoje está 31,5% abaixo" (o tom só diz o lado) */
const distancia = computed(() => {
  const t = teto.value
  if (!t || !(t.consenso > 0) || !(t.preco > 0)) return null
  const x = t.preco / t.consenso - 1
  if (Math.abs(x) < 0.0005) return { antes: 'Hoje está ', texto: 'no preço teto', lado: 'junto' as const }
  return { antes: 'Hoje está ', texto: `${nf1.format(Math.abs(x) * 100)}% ${x < 0 ? 'abaixo' : 'acima'}`, lado: x < 0 ? 'abaixo' as const : 'acima' as const }
})
</script>

<template>
  <section class="hac" aria-label="Calculadoras, proventos, rankings e filme">
    <!-- Calculadoras: o preço teto já calculado -->
    <article v-if="teto && teto.consenso > 0" class="hac__cartao hac__cartao--calc" aria-labelledby="hac-calc">
      <div class="hac__cab">
        <span class="hac__rotulo">Calculadoras</span>
        <NuxtLink to="/calculadoras" class="hac__ver">Ver as {{ TOTAL_DE_CALCULADORAS }}<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></NuxtLink>
      </div>
      <h2 id="hac-calc" class="hac__titulo">Quanto pagar por uma ação?</h2>
      <NuxtLink :to="`/calculadora/preco-teto/${TICKER}`" class="hac__ativo" :aria-label="`Preço teto de ${TICKER}, ${teto.nome}, cotação ${reais(teto.preco)}. Abrir a conta`">
        <NuAssetLogo :ticker="TICKER" letter="P" tile-bg="var(--nu-painel)" tile-fg="var(--nu-ink)" :size="30" :radius="8" decorativo />
        <span class="hac__ativo-nome"><b>{{ TICKER }}</b> <span>{{ teto.nome }}</span></span>
        <span class="hac__ativo-preco">{{ reais(teto.preco) }}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
      </NuxtLink>
      <div class="hac__resultado">
        <span class="hac__res-txt">
          <span class="hac__res-rotulo">Preço teto</span>
          <span class="hac__res-num">{{ reais(teto.consenso) }}</span>
        </span>
        <span v-if="distancia" class="hac__selo" :class="`hac__selo--${distancia.lado}`"><span class="hac__selo-antes">{{ distancia.antes }}</span>{{ distancia.texto }}</span>
      </div>
      <NuxtLink to="/calculadora/preco-teto" class="hac__abrir">Abrir a calculadora<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></NuxtLink>
    </article>

    <!-- Proventos: quem paga esta semana -->
    <article v-if="semana" class="hac__cartao hac__cartao--prov" aria-labelledby="hac-prov">
      <div class="hac__cab">
        <span class="hac__rotulo">Proventos</span>
        <NuxtLink to="/dividendos/agenda" class="hac__ver">Ver a agenda<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></NuxtLink>
      </div>
      <h2 id="hac-prov" class="hac__titulo">{{ semana.titulo }}</h2>
      <p class="hac__conta"><b>{{ semana.total }}</b><span>{{ semana.total === 1 ? 'pagamento' : 'pagamentos' }}, {{ semana.periodo }}</span></p>
      <ul class="hac__linhas">
        <li v-for="l in semana.linhas" :key="`${l.ticker}-${l.data}`">
          <NuxtLink :to="`/dividendos/${l.ticker}`" class="hac__linha hac__linha--prov">
            <span class="hac__data">{{ l.dia }}</span>
            <NuAssetLogo :ticker="l.ticker" :letter="l.ticker.charAt(0)" tile-bg="var(--nu-painel)" tile-fg="var(--nu-ink)" :size="30" :radius="8" decorativo />
            <span class="hac__papel"><b>{{ l.ticker }}</b> <span>{{ l.nome }}</span></span>
            <span class="hac__valor">{{ l.valor }}</span>
          </NuxtLink>
        </li>
      </ul>
    </article>

    <!-- Rankings: quem mais paga proventos -->
    <article v-if="dy" class="hac__cartao hac__cartao--rank" aria-labelledby="hac-rank">
      <div class="hac__cab">
        <span class="hac__rotulo">Rankings</span>
        <NuxtLink to="/rankings" class="hac__ver hac__ver--forte">Ver os {{ totalDeRankings }}<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg></NuxtLink>
      </div>
      <div class="hac__rank-titulo">
        <h2 id="hac-rank"><NuxtLink to="/ranking/maiores-dividend-yield">Quem mais paga proventos</NuxtLink></h2>
        <span>em 12 meses</span>
      </div>
      <ol class="hac__linhas">
        <li v-for="(l, i) in dy" :key="l.ticker">
          <NuxtLink :to="`/asset/${l.ticker}`" class="hac__linha hac__linha--rank">
            <span class="hac__pos" :class="{ 'hac__pos--1': i === 0 }">{{ i + 1 }}º</span>
            <NuAssetLogo :ticker="l.ticker" :letter="l.ticker.charAt(0)" tile-bg="var(--nu-painel)" tile-fg="var(--nu-ink)" :size="32" :radius="8" decorativo />
            <span class="hac__rank-meio">
              <span class="hac__papel hac__papel--rank"><b>{{ l.ticker }}</b><span>{{ ` ${l.nome}` }}</span></span>
              <span class="hac__trilho"><span class="nu-t4-draw" :style="{ width: `${(l.valor / maiorDy) * 100}%`, animationDelay: `${0.6 + i * 0.09}s` }" /></span>
            </span>
            <span class="hac__valor">{{ l.texto }}</span>
          </NuxtLink>
        </li>
      </ol>
    </article>

    <HomeFilmeCartao class="hac__filme" />
  </section>
</template>

<style scoped>
.hac { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: auto 248px; gap: 16px; }
.hac__cartao {
  box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; min-width: 0;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra); padding: 20px 24px;
}
.hac__cartao--rank { gap: 0; padding-bottom: 16px; }
.hac__cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 22px; }
.hac__rotulo { font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-gray); }
.hac__ver { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: var(--nu-w-texto); color: var(--nu-gray); white-space: nowrap; border-radius: var(--nu-r-tag-p); }
.hac__ver--forte { font-weight: var(--nu-w-medio); color: var(--nu-ink); gap: 2px; }
.hac__ver svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.hac__ver:hover { color: var(--nu-ink); }
.hac__ver:hover svg { transform: translateX(2px); }
.hac__titulo { margin: 0; font-size: 20px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1.2; }

.hac__ativo {
  display: flex; align-items: center; gap: 10px; height: 46px; box-sizing: border-box; padding: 0 12px 0 8px;
  border-radius: var(--nu-r-pill); border: 1px solid var(--nu-botao-contorno); background: var(--nu-white); color: var(--nu-ink);
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.hac__ativo:hover { border-color: var(--nu-sand-3); background: var(--nu-page); }
.hac__ativo svg { color: var(--nu-gray); flex: none; }
.hac__ativo-nome { flex: 1; min-width: 0; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hac__ativo-nome b { font-weight: var(--nu-w-medio); }
.hac__ativo-nome span, .hac__ativo-preco { color: var(--nu-gray); }
.hac__ativo-preco { font-size: 14px; font-variant-numeric: tabular-nums; }
.hac__resultado { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 14px 16px; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); }
.hac__res-txt { display: flex; flex-direction: column; gap: 4px; }
.hac__res-rotulo { font-size: 13px; color: var(--nu-gray); }
.hac__res-num { white-space: nowrap; font-size: 38px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; }
.hac__selo { font-size: 13.5px; font-weight: var(--nu-w-medio); border-radius: var(--nu-r-pill); padding: 5px 10px; white-space: nowrap; margin-bottom: 4px; }
.hac__selo--abaixo { color: var(--nu-green-text); background: var(--nu-green-bg); }
.hac__selo--acima { color: var(--nu-red-text); background: var(--nu-red-bg); }
.hac__selo--junto { color: var(--nu-gray); background: var(--nu-white); }
.hac__abrir { display: inline-flex; align-self: flex-start; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-blue-text); margin-top: auto; min-height: 24px; border-radius: var(--nu-r-tag-p); }
.hac__abrir svg { transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.hac__abrir:hover { text-decoration: underline; text-underline-offset: 3px; }
.hac__abrir:hover svg { transform: translateX(2px); }

.hac__conta { display: flex; align-items: baseline; gap: 8px; margin: 0; }
.hac__conta b { font-size: 38px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1; font-variant-numeric: tabular-nums; }
.hac__conta span { font-size: 14px; color: var(--nu-gray); }
.hac__linhas { list-style: none; margin: auto 0 0; padding: 0; display: flex; flex-direction: column; }
.hac__linhas li + li { border-top: 1px solid var(--nu-cartao-fio); }
.hac__linha { display: grid; align-items: center; column-gap: 10px; height: 42px; color: var(--nu-ink); border-radius: var(--nu-r-tag); transition: background-color var(--nu-dur-media) var(--nu-ease-cor); }
.hac__linha:hover { background: var(--nu-page); }
.hac__linha--prov { grid-template-columns: 44px 30px 1fr auto; }
.hac__linha--rank { grid-template-columns: 22px 32px 1fr auto; }
.hac__data { font-size: 13px; font-weight: var(--nu-w-medio); color: var(--nu-gray); font-variant-numeric: tabular-nums; }
.hac__papel { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 14.5px; }
.hac__papel b { font-weight: var(--nu-w-medio); }
.hac__papel span { color: var(--nu-gray); }
.hac__papel--rank { font-size: 13px; }
.hac__papel--rank b { font-size: 14px; }
.hac__valor { font-size: 14.5px; font-weight: var(--nu-w-medio); white-space: nowrap; font-variant-numeric: tabular-nums; padding-left: 2px; }

.hac__rank-titulo { display: flex; align-items: baseline; gap: 6px; margin-top: 8px; flex-wrap: wrap; }
.hac__rank-titulo h2 { margin: 0; font-size: 17px; font-weight: var(--nu-w-medio); letter-spacing: -0.015em; }
.hac__rank-titulo h2 a { color: var(--nu-ink); border-radius: var(--nu-r-tag-p); }
.hac__rank-titulo h2 a:hover { text-decoration: underline; text-underline-offset: 3px; }
.hac__rank-titulo span { font-size: 13px; color: var(--nu-gray); }
.hac__cartao--rank .hac__linhas { margin-top: 6px; }
.hac__pos { font-size: 17px; font-weight: var(--nu-w-display); letter-spacing: -0.02em; color: var(--nu-gray); }
.hac__pos--1 { color: var(--nu-ink); }
.hac__rank-meio { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.hac__trilho { display: block; height: 4px; border-radius: var(--nu-r-pill); background: var(--nu-painel-fio); }
.hac__trilho span { display: block; height: 100%; border-radius: var(--nu-r-pill); background: var(--nu-ink); animation-duration: .9s; }

.hac__ver:focus-visible, .hac__ativo:focus-visible, .hac__abrir:focus-visible, .hac__linha:focus-visible, .hac__rank-titulo h2 a:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

@media (max-width: 1023px) {
  .hac { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; gap: 12px; }
  /* no celular a ordem do quadro: calculadora, ranking, filme, proventos */
  .hac__cartao--calc { order: 1; }
  .hac__cartao--rank { order: 2; }
  .hac__filme { order: 3; }
  .hac__cartao--prov { order: 4; }
  .hac__res-num { font-size: 32px; }
  /* no celular o selo fica curto, como no quadro: "31,5% abaixo" */
  .hac__selo-antes { display: none; }
}
</style>
