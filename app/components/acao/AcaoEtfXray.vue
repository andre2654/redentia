<script setup lang="ts">
// Raio-X de ETF — layout "duas bandas finas" (Opção B, escolhida pelo dono em
// 19/08/2026 no canvas de variantes). Anatomia das outras seções da página:
// H2 2 linhas à esquerda + conteúdo à direita, uma banda por assunto:
//   Banda 1 (branca) "Dentro do ETF."     — barra por tipo + top-5 posições
//   Banda 2 (creme)  "O custo e o movimento." — cards de custo (com o número
//     sentível de "10 anos"), taxa-sobre-taxa quando existe, correlação 12m
// O detalhe completo (carteira inteira, exposição look-through com "via",
// matriz 90d/12m, ficha cadastral, avisos) abre no AcaoEtfXrayModal — mesma
// decisão do Diário da tese: a página é o gancho, o modal é a leitura.
// as_of da CVM sempre visível; carteira >3 meses ganha badge de staleness.
// Robustez (11/11/2026): a 1ª banda abre com o eyebrow da seção (o mesmo rótulo
// da barra, "Por dentro"), como todas as outras do /asset; a data é o NuSelo de
// contorno e o "mais de 3 meses" o âmbar; cada linha leva ao ativo com uma seta
// discreta (que fica cobalto e anda no hover), no lugar do círculo azul cheio em
// toda linha; os cartões de custo são o branco, sem subir (não são clicáveis);
// as leituras são o NuSelo; "Ver a carteira completa" e a matriz abrem pelo
// NuLinkSeta; cada banda entra com o v-revelar (não mais com nu-fade no mount).
// Segunda passada (08/12/2026): o bloco mora numa sanfona do /asset. Sem faixa nem
// respiro de faixa; o 1º H2 ("Dentro do ETF.") fica no HTML só para o leitor de tela
// quando `embutido` (a sanfona já diz "Dentro do ETF"); a barra é a NuBarra com a
// NuLegenda; a data da carteira é texto de meta (não chip); rótulos sem caixa alta.
import type { AcaoEtfXrayVM, AcaoTag } from '~/types/acao'

defineProps<{ ticker: string; xray: AcaoEtfXrayVM; eyebrow?: string; embutido?: boolean }>()

const open = ref(false)
const tomDoSelo = (v: AcaoTag['variant']) => (v === 'green' ? 'verde' : v === 'amber' ? 'ambar' : 'neutro')
</script>

<template>
  <div class="axb-raiz" :class="{ 'axb-raiz--embutido': embutido }">
    <section v-contexto-chat="{ id: `etf-dentro:${ticker}`, tipo: 'grafico', rotulo: `Dentro do ${ticker}` }" class="axb">
      <div class="axb__cols">
        <div v-revelar class="axb__left">
          <NuEyebrow v-if="eyebrow" como="p">{{ eyebrow }}</NuEyebrow>
          <h2 class="axb__title" :class="{ 'nu-sr-only': embutido }">Dentro<br class="axb__quebra"> do ETF.</h2>
          <div class="axb__sub">{{ xray.subLine }}</div>
          <p class="axb__meta">
            {{ xray.asOfLabel }}
            <NuSelo v-if="xray.stale" tom="ambar" tamanho="p" ponto>Mais de 3 meses</NuSelo>
          </p>
        </div>

        <div v-revelar class="axb__content">
          <template v-if="xray.compBar.length">
            <NuBarra :fatias="xray.compBar.map((s) => ({ valor: s.pct, cor: s.color, rotulo: s.label }))" :altura="10" />
            <NuLegenda :itens="xray.compBar.map((s) => ({ rotulo: s.label, cor: s.color, valor: s.pctLabel }))" class="axb__legend" />
          </template>

          <ul class="axb__rows">
            <li v-for="h in xray.top" :key="h.rank">
              <component
                :is="h.ticker ? 'a' : 'div'"
                v-bind="h.ticker ? { href: `/asset/${h.ticker}` } : {}"
                v-contexto-chat="h.ticker ? null : { id: `etf-posicao:${ticker}:${h.rank}`, tipo: 'posicao', rotulo: rotuloCurto(`${h.name} no ${ticker}`), texto: `${h.rank}º maior posição do ${ticker}: ${h.name}, ${h.pctLabel}` }"
                class="axb__row"
                :class="{ 'axb__row--link': h.ticker }"
              >
                <span class="axb__row-rank">{{ h.rank }}</span>
                <span class="axb__row-name">
                  <b v-if="h.ticker">{{ h.ticker }}</b>
                  <span v-if="!h.ticker || h.name !== h.ticker" class="axb__row-sub">{{ h.name }}</span>
                </span>
                <NuBarra :valor="h.pct" :maximo="Math.max(xray.top[0]?.pct ?? 1, 0.01)" tom="azul" class="axb__row-bar" />
                <span class="axb__row-pct">{{ h.pctLabel }}</span>
                <svg v-if="h.ticker" class="axb__go" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                <span v-else class="axb__go" aria-hidden="true" />
              </component>
            </li>
          </ul>

          <div class="axb__foot">
            <span v-if="xray.moreCount > 0" class="axb__more-label">+ {{ xray.moreCount }} posições menores</span>
            <button type="button" class="nu-secao__mais nu-secao__mais--p" @click="open = true">Ver a carteira completa</button>
          </div>
        </div>
      </div>
    </section>

    <section v-if="xray.feeCards.length || xray.pageCorr.length" v-contexto-chat="{ id: `etf-custo:${ticker}`, tipo: 'grafico', rotulo: `Custo do ${ticker}` }" class="axb axb--custo">
      <div class="axb__cols">
        <div v-revelar class="axb__left">
          <h2 class="axb__title">O custo e<br class="axb__quebra"> o movimento.</h2>
          <div class="axb__sub">A taxa que sai da cota todo dia, e o que o fundo realmente diversifica.</div>
        </div>

        <div v-revelar class="axb__content">
          <div v-if="xray.feeCards.length" class="axb__cards">
            <div
              v-for="c in xray.feeCards" :key="c.label"
              v-contexto-chat="{ id: `etf-taxa:${ticker}:${c.label}`, tipo: 'grafico', rotulo: rotuloCurto(`${c.label} ${ticker}`), texto: [`${c.label} (${ticker}): ${c.value}`, c.tag?.text].filter(Boolean).join('\n') }"
              class="nu-cartao-b nu-cartao-b--p axb__card"
            >
              <div class="axb__card-label">{{ c.label }}</div>
              <div class="axb__card-value">{{ c.value }}</div>
              <NuSelo v-if="c.tag" :tom="tomDoSelo(c.tag.variant)" tamanho="p" class="axb__card-selo">{{ c.tag.text }}</NuSelo>
              <div v-if="c.label.startsWith('Em 10 anos')" class="axb__card-note">só de taxa, sem juros compostos</div>
            </div>
          </div>

          <template v-if="xray.feeNested.length">
            <div class="axb__lbl">Taxa sobre taxa: os fundos investidos</div>
            <NuStatList :rows="xray.feeNested" />
          </template>
          <p v-if="xray.feeNote" class="axb__note">{{ xray.feeNote }}</p>

          <template v-if="xray.pageCorr.length">
            <div class="axb__lbl">Correlação · 12 meses</div>
            <div v-contexto-chat="{ id: `etf-correlacao:${ticker}`, tipo: 'grafico', rotulo: `Correlação ${ticker}`, texto: `Correlação de 12 meses do ${ticker}: ${xray.pageCorr.map((r) => `${r.symbol} ${r.corrLabel} (${r.tag.text})`).join('; ')}` }" class="axb__corr">
              <div v-for="r in xray.pageCorr" :key="r.symbol" class="axb__corr-row">
                <span class="axb__corr-sym">{{ r.symbol }}</span>
                <span class="axb__corr-track">
                  <span class="axb__corr-mid" />
                  <span class="axb__corr-fill" :class="{ 'axb__corr-fill--neg': r.neg }" :style="r.neg ? { right: '50%', width: `${r.magPct / 2}%` } : { left: '50%', width: `${r.magPct / 2}%` }" />
                </span>
                <span class="axb__corr-val" :class="{ 'axb__corr-val--neg': r.neg }">{{ r.corrLabel }}</span>
                <NuSelo :tom="tomDoSelo(r.tag.variant)" tamanho="p" class="axb__corr-selo">{{ r.tag.text }}</NuSelo>
              </div>
            </div>
            <p class="axb__mais"><button type="button" class="nu-secao__mais nu-secao__mais--p" @click="open = true">Matriz completa e exposição por setor</button></p>
          </template>
        </div>
      </div>
    </section>

    <AcaoEtfXrayModal :open="open" :ticker="ticker" :as-of-label="xray.asOfLabel" :modal="xray.modal" @close="open = false" />
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): sem faixa (o bloco mora na coluna da página ou numa
   sanfona), título de bloco numa linha (20/600), as linhas com o fio da base, os
   cartões de custo no cartão pequeno, rótulos em 15/600 sem caixa alta */
.axb { padding: var(--nu-respiro-bloco) var(--nu-coluna); }
.axb-raiz--embutido .axb { padding: 8px 0 32px; }
.axb-raiz--embutido .axb--custo { padding-top: 32px; border-top: 1px solid var(--nu-cartao-fio); }
.axb__cols { display: grid; grid-template-columns: minmax(0, 300px) minmax(0, 1fr); gap: 24px 64px; align-items: start; }
.axb__left { display: flex; flex-direction: column; gap: 12px; align-items: flex-start; min-width: 0; }
.axb__title { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.axb__quebra { display: none; }
.axb__sub { color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }
.axb__meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0; color: var(--nu-gray); font-size: 13px; }
.axb__content { min-width: 0; }
.axb__legend { margin-top: 12px; }

.axb__rows { list-style: none; margin: 16px 0 0; padding: 0; position: relative; isolation: isolate; border-bottom: 1px solid var(--nu-cartao-fio); }
.axb__row {
  position: relative; display: flex; align-items: center; gap: 14px; min-height: 52px; padding: 8px 0; border-top: 1px solid var(--nu-cartao-fio);
  color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent;
}
.axb__row--link::before {
  content: ''; position: absolute; inset: 2px -8px; z-index: -1; border-radius: 12px; background: var(--nu-row-hover);
  opacity: 0; transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
}
.axb__row--link:hover::before, .axb__row--link:focus-visible::before { opacity: 1; }
.axb__row--link:hover .axb__row-name b { color: var(--nu-blue-text); }
.axb__row--link:focus-visible { outline: none; }
.axb__row--link:focus-visible::before { outline: 3px solid var(--nu-blue); }
.axb__row-rank { width: 20px; flex-shrink: 0; color: var(--nu-gray); font-size: 13px; text-align: right; font-variant-numeric: tabular-nums; }
.axb__row-name { flex: 1.1; min-width: 0; display: flex; align-items: baseline; gap: 8px; }
.axb__row-name b { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.axb__row-sub { color: var(--nu-gray); font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.axb__row-bar { flex: 1; min-width: 70px; }
.axb__row-pct { min-width: 60px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); text-align: right; font-variant-numeric: tabular-nums; }
.axb__go { width: 16px; flex-shrink: 0; color: var(--nu-gray); transition: color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida); }
.axb__row--link:hover .axb__go, .axb__row--link:focus-visible .axb__go { color: var(--nu-blue-text); transform: translateX(2px); }

.axb__foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 4px; flex-wrap: wrap; }
.axb__more-label { color: var(--nu-gray); font-size: 14px; }
.axb__mais { margin: 4px 0 0; }

.axb__cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr)); gap: 12px; }
.axb__card { padding: 20px; display: flex; flex-direction: column; align-items: flex-start; }
.axb__card-label { color: var(--nu-gray); font-size: 14px; }
.axb__card-value { margin-top: 6px; color: var(--nu-ink); font-size: 28px; font-weight: var(--nu-w-texto); letter-spacing: -0.03em; line-height: 1.1; font-variant-numeric: tabular-nums; }
.axb__card-selo { margin-top: 10px; }
.axb__card-note { margin-top: 8px; color: var(--nu-gray); font-size: 13px; }

.axb__lbl { margin-top: 32px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.axb__note { margin: 12px 0 0; max-width: 620px; color: var(--nu-gray); font-size: 13.5px; line-height: 1.55; }

.axb__corr { margin-top: 8px; }
.axb__corr-row { display: flex; align-items: center; gap: 16px; min-height: 48px; padding: 8px 0; border-top: 1px solid var(--nu-cartao-fio); }
.axb__corr-sym { width: 74px; flex-shrink: 0; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); }
.axb__corr-selo { flex: none; }
.axb__corr-track { position: relative; flex: 1; height: 6px; background: var(--nu-painel-fio); border-radius: var(--nu-r-pill); }
.axb__corr-mid { position: absolute; left: 50%; top: -4px; bottom: -4px; width: 2px; background: var(--nu-sand); border-radius: 1px; }
.axb__corr-fill { position: absolute; top: 0; bottom: 0; background: var(--nu-green); border-radius: var(--nu-r-pill); }
.axb__corr-fill--neg { background: var(--nu-red); }
.axb__corr-val { width: 48px; color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); text-align: right; font-variant-numeric: tabular-nums; }
.axb__corr-val--neg { color: var(--nu-red-text); }

@media (max-width: 1023px) {
  .axb__cols { grid-template-columns: minmax(0, 1fr); }
  .axb__row-bar { min-width: 46px; }
}
@media (prefers-reduced-motion: reduce) {
  .axb__row--link::before, .axb__go, .axb__row-name b { transition: none; }
  .axb__row--link:hover .axb__go { transform: none; }
}
</style>
