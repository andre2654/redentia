<script setup lang="ts">
/**
 * NuTabelaCartao: O cartão de tabela do site (segunda passada, 08/12/2026).
 * Uma peça só para toda tabela: calculadoras, proventos, rankings, setores,
 * Tesouro, agenda, guias, carteira. Por dentro é a `.nu-tabela` de base.css
 * (cabeçalho 44 no creme quase branco, 13px 600 cinza, linhas de 56, fio
 * creme, número à direita com algarismo tabular). O `CalcTableCard` é este
 * mesmo cartão com os nomes antigos das props.
 *
 * Dois jeitos de usar:
 *
 *   1. Com os dados (a peça monta a <table>):
 *   <NuTabelaCartao titulo="Os últimos 12 meses" apoio="Proventos pagos por ação."
 *     :colunas="['Data com', 'Tipo', 'Valor']" :linhas="linhas" :rodape="['Total', '', 'R$ 4,12']"
 *     :visiveis="12" nota="Fonte: B3." />
 *
 *   2. Com a sua <table class="nu-tabela"> no slot (linha clicável, ativo com logo, variação):
 *   <NuTabelaCartao :visiveis="10" :total="linhas.length" v-model:aberta="aberta">
 *     <template #default="{ escondida }">
 *       <table class="nu-tabela nu-tabela--presa">
 *         <thead><tr><th scope="col" class="nu-tabela__pos">#</th><th scope="col">Ativo</th><th scope="col" class="nu-tabela__num">DY</th></tr></thead>
 *         <tbody><tr v-for="(l, i) in linhas" v-show="!escondida(i)" :key="l.t" class="nu-tabela__clicavel">…</tr></tbody>
 *       </table>
 *     </template>
 *     <template #pe>Ações. Atualizado depois de cada pregão.</template>
 *   </NuTabelaCartao>
 *
 * Props
 *   titulo, apoio      a cabeça do cartão (17px 600 e 14px cinza), antes do cabeçalho da tabela
 *   tituloTag          a tag do título: h2 · h3 (padrão) · p (o título é do cartão, não da página)
 *   nota               a linha cinza de 13px no pé do cartão (a fonte, o "Observe…")
 *   colunas / linhas   os dados (modo 1). Coluna: texto, ou { rotulo, num?, forte?, celular? }
 *                      celular: 'some' (a coluna some no celular, fica no HTML) ou o índice
 *                      da coluna em cuja 2ª linha (cinza) o valor desce no celular;
 *                      rotuloCel: o prefixo do valor dobrado ("pago em")
 *   rodape             a linha de soma (tfoot, em 600)
 *   numeros            'auto' (padrão): a coluna em que toda célula começa com número ou R$
 *                      vai à direita · true: todas menos a 1ª · false: nenhuma
 *   forte              índice da coluna forte (tinta 600): a métrica que a pessoa veio ver
 *   destaque           índice da coluna destacada (fundo azul claro, o comparativo)
 *   visiveis           quantas linhas a tela mostra; o resto fica no HTML, escondido (v-show)
 *   total              (modo 2) quantas linhas a tabela tem, para o "Ver os N"
 *   aberta             v-model:aberta, mostra todas
 *   mais               o botão "Ver os N" no pé (padrão: sim, quando há linha escondida)
 *   rotuloMais / rotuloMenos   o texto do botão ("Ver os 48" / "Ver menos")
 *   densa              linhas de 48 (a agenda)
 *   presa              a 1ª coluna presa entre 641 e 760 (padrão: sim)
 *   matriz             a tabela é uma matriz (projeção ano a ano, comparativo): no celular
 *                      rola de lado com a 1ª coluna presa e a sombra na borda. Sem ela, no
 *                      celular a tabela é uma LISTA: não rola; as colunas decidem (abaixo)
 *   solto              sem o cartão (dentro de uma sanfona ou de outro cartão)
 *   carregando         o esqueleto com as mesmas medidas (cabeçalho 44, linhas 56 ou 48)
 *   linhasEsqueleto, colunasEsqueleto   o tamanho do esqueleto (6 × 4)
 *   ocupada            o dado novo chegando: a tabela de antes fica, esmaecida (aria-busy)
 *   cartoesNoCelular   no celular (≤ 640), um cartão por linha (rótulo da coluna acima do valor):
 *                      para tabela de TEXTO (comparação, metodologia), onde a linha de lista não cabe
 *   rotuloTabela       o nome da região que rola, para o leitor de tela
 * Slots: `topo` (a pergunta e um botão, numa faixa de 68px com fio embaixo),
 *   default (modo 2: a sua tabela; recebe `escondida(i)`), `pe` (13px cinza à
 *   esquerda; o "Ver os N" fica à direita), `acao` (à direita do título).
 * Evento: update:aberta.
 */
/** celular: 'some' (some no celular) · n (desce para a 2ª linha da coluna n no celular) */
type Coluna = string | { rotulo: string; num?: boolean; forte?: boolean; celular?: 'some' | number; rotuloCel?: string }

const props = withDefaults(defineProps<{
  titulo?: string
  apoio?: string
  tituloTag?: 'h2' | 'h3' | 'h4' | 'p'
  nota?: string
  colunas?: Coluna[]
  linhas?: (string | number | null | undefined)[][]
  rodape?: (string | number)[]
  numeros?: 'auto' | boolean
  forte?: number
  destaque?: number
  visiveis?: number
  total?: number
  mais?: boolean
  rotuloMais?: string
  rotuloMenos?: string
  densa?: boolean
  presa?: boolean
  matriz?: boolean
  solto?: boolean
  carregando?: boolean
  linhasEsqueleto?: number
  colunasEsqueleto?: number
  ocupada?: boolean
  cartoesNoCelular?: boolean
  rotuloTabela?: string
  /** o chip do chat em cada linha (o cursor mágico do ChatSeletor): só no modo 1 */
  contexto?: boolean
}>(), {
  tituloTag: 'h3', numeros: 'auto', mais: true, rotuloMenos: 'Ver menos', presa: true,
  linhasEsqueleto: 6, colunasEsqueleto: 4, contexto: true,
})
const aberta = defineModel<boolean>('aberta', { default: false })
const slots = useSlots()

const cols = computed(() => (props.colunas ?? []).map((c) => (typeof c === 'string' ? { rotulo: c } : c)))
const rows = computed(() => (props.linhas ?? []).map((r) => r.map((c) => (c == null ? '' : String(c)))))
const NUMERICO = /^[−+-]?\s*(?:R\$\s*)?\d/
const colunasDeNumero = computed(() => {
  const set = new Set<number>()
  cols.value.forEach((c, j) => { if (c.num) set.add(j) })
  if (props.numeros === false) return set
  for (let j = 1; j < cols.value.length; j++) {
    if (props.numeros === true || (rows.value.length && rows.value.every((r) => NUMERICO.test((r[j] ?? '').trim())))) set.add(j)
  }
  return set
})
const ehForte = (j: number) => j === props.forte || cols.value[j]?.forte
/** a coluna j some no celular (escondida, ou dobrada para a 2ª linha de outra) */
const soDesk = (j: number) => cols.value[j]?.celular != null
/** as colunas que descem para a 2ª linha da coluna j no celular */
const dobradasEm = (j: number) => cols.value.map((c, k) => (c.celular === j ? k : -1)).filter((k) => k >= 0)

const nLinhas = computed(() => props.total ?? rows.value.length)
/** a linha i fica escondida? (as que passam de `visiveis`, enquanto não abrir) */
const escondida = (i: number) => props.visiveis != null && !aberta.value && i >= props.visiveis
const temEscondida = computed(() => props.visiveis != null && nLinhas.value > props.visiveis)
const textoMais = computed(() => (aberta.value ? props.rotuloMenos : (props.rotuloMais ?? `Ver os ${nLinhas.value}`)))

const idTabela = useId()
const sobre = useSobreDoContexto()
const chipDaLinha = (r: string[]) => (props.contexto && cols.value.length
  ? { id: `tabela:${sobre.value}:${cols.value[0]!.rotulo}:${r[0]}`, tipo: 'grafico', rotulo: rotuloComSobre(`${cols.value[0]!.rotulo} ${r[0]}`, sobre.value), texto: cols.value.map((c, j) => `${c.rotulo}: ${r[j] ?? ''}`).join(' · ') }
  : undefined)
const nomeDaRegiao = computed(() => props.rotuloTabela ?? (props.titulo ? `Tabela: ${props.titulo}` : cols.value.length ? `Tabela: ${cols.value.map((c) => c.rotulo).join(', ')}` : 'Tabela'))
const temCabeca = computed(() => !!(props.titulo || props.apoio || slots.acao))
const temPe = computed(() => !!(props.nota || slots.pe || (props.mais && temEscondida.value)))
/** a matriz chegou ao fim da rolagem lateral? (o véu da borda direita some) */
const fimDaRolagem = ref(false)
function medirRolagem(e: Event) {
  const el = e.currentTarget as HTMLElement
  fimDaRolagem.value = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
}
</script>

<template>
  <div
    class="ntc" :class="{ 'nu-cartao-b': !solto, 'ntc--solto': solto, 'ntc--densa': densa, 'ntc--cartoes': cartoesNoCelular, 'ntc--ocupada': ocupada }"
    :aria-busy="carregando || ocupada || undefined"
  >
    <div v-if="temCabeca" class="ntc__cabeca">
      <div class="ntc__cabeca-texto">
        <component :is="tituloTag" v-if="titulo" class="ntc__titulo">{{ titulo }}</component>
        <p v-if="apoio" class="ntc__apoio">{{ apoio }}</p>
      </div>
      <div v-if="$slots.acao" class="ntc__acao"><slot name="acao" /></div>
    </div>
    <div v-if="$slots.topo" class="ntc__topo"><slot name="topo" /></div>

    <!-- o esqueleto: as mesmas medidas da tabela (o cartão não pula quando o dado chega) -->
    <div v-if="carregando" class="ntc__esqueleto" aria-hidden="true">
      <div class="ntc__esq-cabeca"><span v-for="j in colunasEsqueleto" :key="j" class="ntc__esq-celula"><NuSkeleton variant="line" height="10px" :width="j === 1 ? '64px' : '48px'" /></span></div>
      <div v-for="i in linhasEsqueleto" :key="i" class="ntc__esq-linha">
        <span v-for="j in colunasEsqueleto" :key="j" class="ntc__esq-celula" :class="{ 'ntc__esq-celula--num': j > 1 }"><NuSkeleton variant="line" height="12px" :width="j === 1 ? '62%' : '56px'" /></span>
      </div>
    </div>

    <template v-else>
      <!-- modo 1, no celular: um cartão por linha (o rótulo da coluna acima do valor) -->
      <ul v-if="cartoesNoCelular && cols.length" class="ntc__cartoes">
        <li v-for="(r, i) in rows" v-show="!escondida(i)" :key="i" v-contexto-chat="chipDaLinha(r)" class="ntc__cartao">
          <p class="ntc__cartao-cabeca"><span class="ntc__cartao-rotulo">{{ cols[0]!.rotulo }}</span>{{ r[0] }}</p>
          <dl class="ntc__cartao-grade">
            <div v-for="(cell, j) in r.slice(1)" :key="j" class="ntc__cartao-item">
              <dt>{{ cols[j + 1]?.rotulo }}</dt>
              <dd :class="{ 'ntc__forte': ehForte(j + 1) }">{{ cell }}</dd>
            </div>
          </dl>
        </li>
      </ul>
      <!-- a tabela que rola de lado também rola pelo teclado (WCAG 2.1.1); na matriz, o véu
           da borda direita diz que tem mais coluna (some quando a rolagem chega ao fim) -->
      <div class="ntc__caixa" :class="{ 'ntc__caixa--matriz': matriz, 'ntc__caixa--fim': fimDaRolagem }">
      <div class="ntc__rola nu-tabela-rola" tabindex="0" role="region" :aria-label="nomeDaRegiao" @scroll.passive="matriz && medirRolagem($event)">
        <table v-if="cols.length" :id="idTabela" class="nu-tabela ntc__tabela" :class="{ 'nu-tabela--densa': densa, 'nu-tabela--presa': presa, 'nu-tabela--matriz': matriz }">
          <thead>
            <tr>
              <th
                v-for="(c, j) in cols" :key="j" scope="col"
                :class="{ 'nu-tabela__num': colunasDeNumero.has(j), 'nu-tabela__destaque': j === destaque, 'nu-tabela__so-desk': soDesk(j) }"
              >{{ c.rotulo }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(r, i) in rows" v-show="!escondida(i)" :key="i" v-contexto-chat="chipDaLinha(r)">
              <component
                :is="j === 0 ? 'th' : 'td'" v-for="(cell, j) in r" :key="j" :scope="j === 0 ? 'row' : undefined"
                :class="{ 'nu-tabela__num': colunasDeNumero.has(j), 'ntc__forte': ehForte(j), 'nu-tabela__destaque': j === destaque, 'nu-tabela__so-desk': soDesk(j) }"
              >{{ cell }}<span v-for="k in dobradasEm(j)" v-show="r[k]" :key="k" class="nu-tabela__sub nu-tabela__so-cel">{{ cols[k]?.rotuloCel ? `${cols[k]!.rotuloCel} ` : '' }}{{ r[k] }}</span></component>
            </tr>
          </tbody>
          <tfoot v-if="rodape?.length">
            <tr>
              <component :is="j === 0 ? 'th' : 'td'" v-for="(cell, j) in rodape" :key="j" :scope="j === 0 ? 'row' : undefined" :class="{ 'nu-tabela__num': colunasDeNumero.has(j), 'nu-tabela__so-desk': soDesk(j) }">{{ cell }}</component>
            </tr>
          </tfoot>
        </table>
        <div v-else :id="idTabela" class="ntc__slot" :class="{ 'ntc__slot--presa': presa, 'ntc__slot--matriz': matriz }"><slot :escondida="escondida" /></div>
      </div>
      <span v-if="matriz" class="ntc__veu" aria-hidden="true" />
      </div>
    </template>

    <div v-if="temPe" class="ntc__pe">
      <p v-if="nota || $slots.pe" class="ntc__nota"><slot name="pe">{{ nota }}</slot></p>
      <button
        v-if="mais && temEscondida && !carregando" type="button" class="nu-secao__mais nu-secao__mais--p ntc__mais"
        :aria-expanded="aberta" :aria-controls="idTabela" @click="aberta = !aberta"
      >{{ textoMais }}</button>
    </div>
  </div>
</template>

<style scoped>
.ntc { overflow: hidden; min-width: 0; transition: opacity var(--nu-dur-media) var(--nu-ease-cor); }
.ntc--solto { overflow: visible; background: none; box-shadow: none; }
.ntc--ocupada { opacity: .5; }

.ntc__cabeca { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px 24px; padding: 20px 24px 16px; }
.ntc__cabeca-texto { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ntc__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.ntc__apoio { margin: 0; max-width: 640px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.5; }
.ntc__acao { flex: none; }
.ntc__topo { display: flex; align-items: center; justify-content: space-between; gap: 12px 24px; min-height: 68px; padding: 12px 24px; border-bottom: 1px solid var(--nu-cartao-fio); }
.ntc--solto .ntc__cabeca, .ntc--solto .ntc__topo { padding-left: 0; padding-right: 0; }

.ntc__rola { border-radius: 0; }
.ntc__caixa { position: relative; }
/* o véu da matriz: só no celular, na borda direita, enquanto ainda tem coluna escondida */
.ntc__veu { display: none; }
@media (max-width: 640px) {
  .ntc__caixa--matriz .ntc__veu {
    display: block; position: absolute; top: 0; right: 0; bottom: 0; z-index: 2; width: 28px; pointer-events: none;
    background: linear-gradient(to left, color-mix(in srgb, var(--nu-white) 92%, transparent), transparent);
    transition: opacity var(--nu-dur-media) var(--nu-ease-cor);
  }
  .ntc__caixa--fim .ntc__veu { opacity: 0; }
}
.ntc__tabela { min-width: 520px; }
.ntc__tabela tbody th { font-weight: var(--nu-w-texto); }
/* a coluna forte: tinta 600 (o antigo `accentCol` em azul virou tinta: um azul por tela) */
.ntc__tabela .ntc__forte, .ntc__cartao .ntc__forte { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.ntc__tabela td { line-height: 1.45; padding-top: 8px; padding-bottom: 8px; }
/* o slot: a tabela de quem usa ocupa a largura */
.ntc__slot :deep(.nu-tabela) { min-width: 520px; }

.ntc__pe { display: flex; align-items: center; justify-content: space-between; gap: 8px 24px; flex-wrap: wrap; min-height: 52px; padding: 10px 24px 12px; border-top: 1px solid var(--nu-cartao-fio); }
.ntc--solto .ntc__pe { padding-left: 0; padding-right: 0; }
.ntc__nota { flex: 1 1 320px; margin: 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.ntc__mais { margin-left: auto; }

/* o esqueleto: cabeçalho 44, linhas 56 (48 na densa), o fio de sempre */
.ntc__esq-cabeca, .ntc__esq-linha { display: flex; align-items: center; gap: 16px; padding: 0 24px; }
.ntc__esq-cabeca { height: 44px; background: var(--nu-tabela-cabeca); border-bottom: 1px solid var(--nu-painel-fio); }
.ntc__esq-linha { height: 56px; border-top: 1px solid var(--nu-cartao-fio); }
.ntc__esq-cabeca + .ntc__esq-linha { border-top: 0; }
.ntc--densa .ntc__esq-linha { height: 48px; }
.ntc__esq-celula { display: flex; flex: 1 1 0; }
.ntc__esq-celula:first-child { flex: 2 1 0; }
.ntc__esq-celula--num { justify-content: flex-end; }

.ntc__cartoes { display: none; }
@media (max-width: 640px) {
  .ntc__cabeca, .ntc__topo, .ntc__pe { padding-left: 16px; padding-right: 16px; }
  .ntc__esq-cabeca, .ntc__esq-linha { padding: 0 16px; }
  .ntc--solto .ntc__cabeca, .ntc--solto .ntc__topo, .ntc--solto .ntc__pe { padding-left: 0; padding-right: 0; }
}
/* do CalcTableCard: no celular (≤ 640, o corte da linha de lista) um cartão por linha, empilhados no cartão branco, separados pelo fio */
@media (max-width: 640px) {
  .ntc--cartoes .ntc__rola { display: none; }
  .ntc--cartoes .ntc__cartoes { display: flex; flex-direction: column; margin: 0; padding: 4px 20px; list-style: none; }
  .ntc__cartao { padding: 16px 0; }
  .ntc__cartao + .ntc__cartao { border-top: 1px solid var(--nu-cartao-fio); }
  .ntc__cartao-cabeca { margin: 0 0 10px; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
  .ntc__cartao-rotulo { display: block; margin-bottom: 2px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); line-height: 1.3; }
  .ntc__cartao-grade { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 16px; margin: 0; }
  .ntc__cartao-item { min-width: 0; }
  .ntc__cartao-item dt { color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); line-height: 1.3; }
  .ntc__cartao-item dd { margin: 2px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); font-variant-numeric: tabular-nums; line-height: 1.4; overflow-wrap: anywhere; }
}
</style>
