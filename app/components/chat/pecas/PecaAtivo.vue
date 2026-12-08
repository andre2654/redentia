<script setup lang="ts">
// O cartão de ativo (leva 3, 06/12/2026). O dono, vendo o WhatsApp: "o card
// ser mais ou menos da cor do ícone e ser menor, sem tanta informação: só o
// valor, variação, gráfico menor, classe, DY e boa". Então:
//  - o ícone GRANDE é o herói, com sombra suave e um contorno fino que segura
//    o ícone quando ele tem a cor do próprio fundo;
//  - o cartão veste a COR DO ATIVO (cartao.cor, a dominante crua do ícone),
//    tratada por utils/corDoAtivo.ts com a MESMA regra do PNG do chat-service;
//  - por dentro, só: ticker, nome, classe, PREÇO, a pílula do dia, o "quando",
//    um traço pequeno do período (sem eixo nem guia) e o DY 12 meses no pé;
//  - a posição da pessoa e o "o que vem" saem do desenho e viram uma legenda
//    de texto simples embaixo do cartão.
//
// A COR: este é o ÚNICO lugar do front em que o fundo não vem de token. A cor
// é do ativo, chega do servidor em runtime e não existe paleta que a contenha.
// Ela entra por variável CSS inline (--cor-do-ativo e --cor-do-ativo-fim, já
// tratadas e com contraste AA garantido pela conta) e a tinta de apoio
// calculada (--pat-tinta-suave). Todo o resto deriva de tokens: a tinta
// principal é --nu-white (modo escuro) ou --nu-ink (modo claro), e os véus
// translúcidos (etiqueta, área do traço, filete do pé) são color-mix desses
// tokens. Sem cor, o modo neutro é 100% token: o carvão da marca
// (--nu-navy-2 a --nu-navy) com a tinta creme.
// Tudo o que é opcional some sem deixar buraco. Desenhado para 320 px.
import type { CartaoDeAtivo, ClasseDoAtivo } from '~/types/chat-pecas'

const props = withDefaults(defineProps<{
  cartao: CartaoDeAtivo
  /** dentro do carrossel: o cartão estica para a altura da faixa e o ícone encolhe um pouco */
  noCarrossel?: boolean
}>(), { noCarrossel: false })

const L = 1000
const A = 200
const uid = useId()
const gradId = computed(() => `pat-${String(uid).replace(/[^a-zA-Z0-9_-]/g, '')}`)

const CLASSE: Record<ClasseDoAtivo, string> = {
  acao: 'Ação', fii: 'FII', etf: 'ETF', bdr: 'BDR', cripto: 'Cripto', tesouro: 'Tesouro', indice: 'Índice', moeda: 'Moeda',
}

const c = computed(() => props.cartao)
const unidade = computed(() => c.value.unidade ?? 'brl')
const classe = computed(() => (c.value.classe ? CLASSE[c.value.classe] : ''))
const preco = computed(() => valorDaPeca(c.value.preco, unidade.value))
const rotuloDoDia = computed(() => (c.value.classe === 'cripto' ? 'em 24h' : 'hoje'))
const sentido = (v: number | undefined) => (v === undefined ? '' : v > 0.004 ? 'sobe' : v < -0.004 ? 'cai' : '')

/** a cor tratada; no neutro o CSS pinta com os tokens e nada vai inline */
const cores = computed(() => coresDoAtivo(c.value.cor))
const estiloDaCor = computed((): Record<string, string> => {
  const k = cores.value
  if (k.modo === 'neutro') return {}
  return { '--cor-do-ativo': k.fundo, '--cor-do-ativo-fim': k.fundoFim, '--pat-tinta-suave': k.tintaSuave }
})
const icone = computed(() => (c.value.icone && /^https?:\/\//i.test(c.value.icone) ? c.value.icone : undefined))

const ys = computed(() => (c.value.serie && c.value.serie.length >= 2 ? c.value.serie : []))
const serie = computed(() => caminhoDaSerie(ys.value, L, A, 0.1))
const area = computed(() => (serie.value.d ? `${serie.value.d}L${L},${A}L0,${A}Z` : ''))
/** a variação no período: a que veio, ou a do primeiro ao último ponto do traço */
const movimento = computed<number | undefined>(() => {
  if (c.value.variacao_no_periodo_pct !== undefined) return c.value.variacao_no_periodo_pct
  const s = ys.value
  if (s.length < 2 || !s[0]) return undefined
  return ((s[s.length - 1]! - s[0]) / Math.abs(s[0])) * 100
})
const periodo = computed(() => c.value.periodo ?? `${ys.value.length} pregões`)

/** do rodapé, só o DY 12 meses (o resto dos destaques saiu do desenho a pedido do dono) */
const dy = computed(() => {
  const d = (c.value.destaques ?? []).find((x) => /^DY\b/i.test(x.rotulo.trim()))
  return d ? { rotulo: d.rotulo, texto: valorDaPeca(d.valor, d.unidade ?? 'pct', { sinal: d.valor < 0 }) } : null
})

const pct1 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
/** a legenda embaixo do cartão: "Você tem R$ 11.526 (6,2% da carteira) · Data-com 12/12" */
const legenda = computed(() => {
  const partes: string[] = []
  const p = c.value.na_carteira
  if (p) partes.push(`Você tem ${valorDaPeca(Math.abs(p.valor) >= 1000 ? Math.round(p.valor) : p.valor, 'brl')} (${pct1.format(p.pct)}% da carteira)`)
  const prox = c.value.proximo?.trim()
  if (prox) partes.push(prox.charAt(0).toUpperCase() + prox.slice(1))
  return partes.join(' · ')
})

const rotulo = computed(() => {
  const x = c.value
  const partes = [`${x.ticker}${x.nome ? `, ${x.nome}` : ''}${classe.value ? ` (${classe.value})` : ''}: ${preco.value}`]
  if (x.variacao_pct !== undefined) partes.push(`${valorDaPeca(x.variacao_pct, 'pct')} ${rotuloDoDia.value}`)
  if (x.quando) partes.push(x.quando)
  if (movimento.value !== undefined && ys.value.length) partes.push(`em ${periodo.value}, ${valorDaPeca(movimento.value, 'pct')}`)
  if (dy.value) partes.push(`${dy.value.rotulo} ${dy.value.texto}`)
  return partes.join('; ')
})
</script>

<template>
  <div class="pta" :class="{ 'pta--carrossel': noCarrossel }">
    <section class="pat" :class="[`pat--${cores.modo}`, { 'pat--carrossel': noCarrossel }]" :style="estiloDaCor" role="group" :aria-label="rotulo">
      <div class="pat__topo">
        <ChatLogoDoAtivo class="pat__icone" :ticker="cartao.ticker" :tamanho="noCarrossel ? 96 : 108" :raio="26" :src="icone" />
        <span v-if="classe" class="pat__classe">{{ classe }}</span>
      </div>

      <p class="pat__ticker">{{ cartao.ticker }}</p>
      <p v-if="cartao.nome" class="pat__nome">{{ cartao.nome }}</p>

      <p class="pat__preco">{{ preco }}</p>
      <p v-if="cartao.variacao_pct !== undefined || cartao.quando" class="pat__dia">
        <span v-if="cartao.variacao_pct !== undefined" class="pat__pilula" :class="sentido(cartao.variacao_pct) && `pat__pilula--${sentido(cartao.variacao_pct)}`">
          <svg v-if="sentido(cartao.variacao_pct)" class="pat__seta" viewBox="0 0 12 12" aria-hidden="true">
            <path :d="sentido(cartao.variacao_pct) === 'sobe' ? 'M2 8 L6 3 L10 8' : 'M2 4 L6 9 L10 4'" />
          </svg>
          <strong>{{ valorDaPeca(cartao.variacao_pct, 'pct') }}</strong> {{ rotuloDoDia }}
        </span>
        <span v-if="cartao.quando" class="pat__quando">{{ cartao.quando }}</span>
      </p>

      <div v-if="serie.d" class="pat__traco">
        <svg :viewBox.attr="`0 0 ${L} ${A}`" preserveAspectRatio="none" class="pat__svg" role="img">
          <title>{{ `${cartao.ticker} em ${periodo}: de ${valorDaPeca(ys[0] ?? 0, unidade)} a ${valorDaPeca(ys[ys.length - 1] ?? 0, unidade)}` }}</title>
          <defs>
            <linearGradient :id="gradId" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" class="pat__stop" stop-opacity="0.22" />
              <stop offset="1" class="pat__stop" stop-opacity="0" />
            </linearGradient>
          </defs>
          <path :d="area" :fill="`url(#${gradId})`" />
          <path :d="serie.d" class="pat__linha" fill="none" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" />
        </svg>
        <p class="pat__periodo">
          <span class="pat__periodo-rot">{{ periodo }}</span>
          <strong v-if="movimento !== undefined" class="pat__mov">{{ valorDaPeca(movimento, 'pct') }}</strong>
        </p>
      </div>

      <p v-if="dy" class="pat__rodape">
        <span class="pat__rodape-rot">{{ dy.rotulo }}</span>
        <strong class="pat__rodape-val">{{ dy.texto }}</strong>
      </p>
    </section>
    <p v-if="legenda" class="pat__legenda">{{ legenda }}</p>
  </div>
</template>

<style scoped>
.pta { display: flex; flex-direction: column; gap: 8px; min-width: 0; max-width: 100%; }
/* no carrossel, o cartão e a legenda entram nas duas linhas da faixa (subgrid):
   todos os cartões ficam com a mesma altura mesmo com legendas de tamanhos diferentes */
.pta--carrossel { display: grid; grid-row: span 2; grid-template-rows: subgrid; gap: inherit; }

.pat {
  /* a tinta principal e os véus por modo; o fundo vem inline (cor do ativo) ou do token (neutro) */
  --pat-tinta: var(--nu-white);
  --pat-veu: color-mix(in oklab, var(--nu-ink) 22%, transparent);
  --pat-filete: color-mix(in oklab, var(--nu-white) 22%, transparent);
  --pat-aro: color-mix(in oklab, var(--nu-white) 30%, transparent);
  position: relative; display: flex; flex-direction: column; min-width: 0; max-width: 100%;
  padding: 16px 16px 14px; border-radius: var(--nu-r-panel);
  background: linear-gradient(155deg, var(--cor-do-ativo) 0%, var(--cor-do-ativo-fim) 100%);
  box-shadow: var(--nu-shadow-escuro); color: var(--pat-tinta);
  font-variant-numeric: tabular-nums;
  animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
/* modo claro (amarelo, ciano claro): tinta escura; o véu clareia em vez de escurecer,
   para a etiqueta ganhar contraste em vez de perder */
.pat--claro {
  --pat-tinta: var(--nu-ink);
  --pat-veu: color-mix(in oklab, var(--nu-white) 55%, transparent);
  --pat-filete: color-mix(in oklab, var(--nu-ink) 16%, transparent);
  --pat-aro: color-mix(in oklab, var(--nu-ink) 14%, transparent);
  box-shadow: var(--nu-shadow-card);
}
/* sem cor (ou cor cinza): o carvão da marca, tudo token */
.pat--neutro {
  --cor-do-ativo: var(--nu-navy-2);
  --cor-do-ativo-fim: var(--nu-navy);
  --pat-tinta: var(--nu-cream-text);
  --pat-tinta-suave: var(--nu-cream-text-78);
  --pat-veu: color-mix(in oklab, var(--nu-cream-text) 10%, transparent);
  --pat-filete: color-mix(in oklab, var(--nu-cream-text) 16%, transparent);
  --pat-aro: color-mix(in oklab, var(--nu-cream-text) 22%, transparent);
}
.pat--carrossel { height: 100%; animation: none; }

.pat__topo { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
/* o herói: sombra suave e o aro fino por fora, que segura o ícone da mesma cor do fundo */
.pat__icone { box-shadow: 0 0 0 1.5px var(--pat-aro), 0 14px 30px -14px color-mix(in oklab, var(--nu-ink) 60%, transparent); }
.pat__classe {
  flex: none; padding: 4px 11px; border-radius: var(--nu-r-pill);
  background: var(--pat-veu); color: var(--pat-tinta);
  /* "Ação", como no quadro: sem caixa alta espaçada (identidade nova, 07/12/2026) */
  font-size: var(--nu-fs-dense); font-weight: var(--nu-w-forte); line-height: 1.5;
}

.pat__ticker { margin: 14px 0 0; font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); line-height: 1.1; overflow-wrap: anywhere; }
.pat__nome { margin: 2px 0 0; color: var(--pat-tinta-suave); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.35; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* o preço é o maior número do cartão */
.pat__preco { margin: 14px 0 0; font-size: 36px; font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1.05; overflow-wrap: anywhere; }
.pat__dia { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin: 10px 0 0; }
/* a pílula é quase branca sobre qualquer fundo: o verde e o vermelho de texto dos tokens passam AA nela */
.pat__pilula {
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: var(--nu-r-pill);
  background: color-mix(in oklab, var(--nu-white) 95%, transparent); color: var(--nu-ink);
  font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.5; white-space: nowrap;
}
.pat__pilula strong { font-weight: var(--nu-w-forte); }
.pat__pilula--sobe { color: var(--nu-green-text); }
.pat__pilula--cai { color: var(--nu-red-text); }
.pat__seta { width: 10px; height: 10px; flex: none; }
.pat__seta path { fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.pat__quando { min-width: 0; color: var(--pat-tinta-suave); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); }

/* o traço pequeno: baixo, sem eixo nem guia, na tinta do cartão; o rótulo do período uma vez só, ao lado */
.pat__traco { display: flex; align-items: flex-end; gap: 12px; margin-top: 16px; }
.pat__svg { flex: 1; min-width: 0; height: 34px; display: block; overflow: visible; animation: pat-tracar var(--nu-dur-entrada) var(--nu-ease-saida) both; }
@keyframes pat-tracar { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
.pat__stop { stop-color: var(--pat-tinta); }
.pat__linha { stroke: var(--pat-tinta); }
.pat__periodo { flex: none; display: flex; flex-direction: column; align-items: flex-end; margin: 0; line-height: 1.3; white-space: nowrap; }
.pat__periodo-rot { color: var(--pat-tinta-suave); font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); }
.pat__mov { font-size: var(--nu-fs-sm); font-weight: var(--nu-w-forte); }

/* o pé: só o DY 12 meses, separado por um filete da própria tinta */
.pat__rodape {
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
  margin: 14px 0 0; padding-top: 11px; border-top: 1px solid var(--pat-filete); font-size: var(--nu-fs-sm); line-height: 1.4;
}
/* no carrossel o pé desce até o fim do cartão esticado; o vão mínimo fica no vizinho de cima */
.pat--carrossel .pat__rodape { margin-top: auto; }
.pat--carrossel :has(+ .pat__rodape) { margin-bottom: 14px; }
.pat__rodape-rot { min-width: 0; color: var(--pat-tinta-suave); font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pat__rodape-val { flex: none; font-weight: var(--nu-w-forte); }

/* a legenda embaixo do cartão (X1Chat, 07/12/2026): na base lisa do creme, que
   o fundo de rabiscos da conversa não deixa ler texto solto */
.pat__legenda {
  width: fit-content; max-width: 100%; margin: 0; padding: 3px 8px; border-radius: var(--nu-r-tag); background: var(--nu-painel);
  color: var(--nu-gray-3); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45; overflow-wrap: break-word;
}
/* no carrossel as legendas alinham entre si: a base ocupa a célula inteira */
.pta--carrossel .pat__legenda { width: auto; min-height: 41px; box-sizing: border-box; }

@media (prefers-reduced-motion: reduce) {
  .pat, .pat__svg { animation: none; }
}
</style>
