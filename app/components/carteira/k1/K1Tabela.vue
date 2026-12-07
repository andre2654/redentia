<script setup lang="ts">
// A tabela da carteira (K1Carteira, a "Carteira B" do canvas): os ativos
// agrupados (por classe, por conta ou por quem mexeu hoje), cada linha com a
// logo, o nome e o ticker, o dia, a barra do peso, o % da carteira, o valor e
// a marca de atenção (um aviso do motor fala do ativo). Clicar numa linha abre
// a gaveta do ativo (K1Gaveta), sem sair da tela.
// Uma marcação só para os dois tamanhos: no computador as quatro colunas do
// quadro; no celular (K1Carteira_cel) o valor em cima do dia, à direita, e a
// barra do peso sai. Os grupos abrem e fecham; o primeiro abre sozinho (todos,
// quando a carteira é curta ou a visão não é por classe).
import { porcento, reais } from '~/utils/moldura'
import { larguraDoPeso, type GrupoDaTabela, type LinhaDaTabela, type ModoDaTabela } from '~/utils/carteiraTabela'

const props = defineProps<{ grupos: GrupoDaTabela[]; modo: ModoDaTabela; selecionada: string | null; rotulo: string }>()
const emit = defineEmits<{ (e: 'abrir', linha: LinhaDaTabela, origem: HTMLElement): void }>()

const { visiveis } = useValoresVisiveis()
const brl = (n: number) => (visiveis.value ? reais(n) : 'R$ ••••')
const maior = computed(() => Math.max(0, ...props.grupos.flatMap((g) => g.linhas.map((l) => l.pct))))
const totalDeLinhas = computed(() => props.grupos.reduce((s, g) => s + g.linhas.length, 0))

// quais grupos estão abertos: o padrão de cada visão, e o que a pessoa trocou por cima
const trocados = ref<Record<string, boolean>>({})
function padrao(g: GrupoDaTabela, i: number): boolean {
  if (props.modo !== 'classe' || totalDeLinhas.value <= 10) return true
  return i === 0
}
const aberto = (g: GrupoDaTabela, i: number) => trocados.value[g.id] ?? padrao(g, i)
function alternar(g: GrupoDaTabela, i: number) {
  trocados.value = { ...trocados.value, [g.id]: !aberto(g, i) }
}
// a linha escolhida mora num grupo fechado (veio de um aviso): o grupo abre
watch(() => props.selecionada, (c) => {
  if (!c) return
  props.grupos.forEach((g, i) => { if (!aberto(g, i) && g.linhas.some((l) => l.chave === c)) trocados.value = { ...trocados.value, [g.id]: true } })
})
const uid = useId()
const idDo = (g: GrupoDaTabela) => `${uid}-${g.id.replace(/[^a-z0-9]/gi, '-')}`
const seta = (v: number) => (v < 0 ? '▼' : '▲')
</script>

<template>
  <div class="k1t" role="group" :aria-label="rotulo" data-clarity-mask="true">
    <div class="k1t__cab" aria-hidden="true">
      <span>Ativo</span><span class="k1t__dir">Hoje</span><span>% da carteira</span><span class="k1t__dir">Valor</span>
    </div>
    <section v-for="(g, i) in grupos" :key="g.id" class="k1t__grupo">
      <h3 class="k1t__gh">
        <button type="button" class="k1t__gb" :aria-expanded="aberto(g, i)" :aria-controls="idDo(g)" @click="alternar(g, i)">
          <span class="k1t__gnome">
            <MolduraIcone nome="abaixo" :tamanho="16" class="k1t__gseta" :class="{ 'k1t__gseta--fechada': !aberto(g, i) }" />
            <span v-if="g.cor" class="k1t__gponto" :style="{ background: g.cor }" aria-hidden="true" />
            <span v-else-if="g.tom === 'alta' || g.tom === 'queda'" class="k1t__gtom" :class="`k1t__gtom--${g.tom}`" aria-hidden="true">{{ g.tom === 'queda' ? '▼' : '▲' }}</span>
            <span class="k1t__gt">{{ g.nome }}</span>
            <span class="k1t__gpct">{{ porcento(g.pct, 1, false) }}</span>
          </span>
          <span class="k1t__gvalor">{{ brl(g.valor) }}</span>
        </button>
      </h3>
      <ul v-show="aberto(g, i)" :id="idDo(g)" class="k1t__lista">
        <li v-for="l in g.linhas" :key="l.chave">
          <button
            type="button" class="k1t__linha" :class="{ 'k1t__linha--sel': selecionada === l.chave }"
            :aria-expanded="selecionada === l.chave" aria-controls="k1-gaveta" aria-haspopup="dialog"
            @click="emit('abrir', l, $event.currentTarget as HTMLElement)"
          >
            <span class="k1t__ativo">
              <NuAssetLogo :ticker="l.ticker" :letter="l.ticker.charAt(0)" tile-bg="var(--nu-band)" tile-fg="var(--nu-ink)" :size="32" :radius="9" decorativo class="k1t__logo" />
              <span class="k1t__nomes">
                <span class="k1t__nome">{{ l.nome }}<span v-if="l.atencao" class="k1t__marca" title="Pede atenção"><span class="nu-sr-only">, pede atenção</span></span></span>
                <span class="k1t__ticker">{{ l.ticker }}</span>
              </span>
            </span>
            <span class="k1t__hoje">
              <span v-if="l.diaPct != null" :class="l.diaPct < 0 ? 'k1t__queda' : l.diaPct > 0 ? 'k1t__alta' : 'k1t__igual'">
                <small v-if="l.diaPct !== 0" aria-hidden="true">{{ seta(l.diaPct) }}</small>{{ porcento(l.diaPct, 2, false) }}<span class="nu-sr-only"> hoje</span>
              </span>
            </span>
            <span class="k1t__peso">
              <span class="k1t__barra" aria-hidden="true"><span :class="{ 'k1t__barra--atencao': l.atencao }" :style="{ width: `${larguraDoPeso(l.pct, maior)}%` }" /></span>
              <span>{{ porcento(l.pct, 1, false) }}<span class="nu-sr-only"> da carteira</span></span>
            </span>
            <span class="k1t__valor">{{ brl(l.valor) }}</span>
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.k1t {
  --k1t-colunas: minmax(0, 1fr) 76px 120px 112px;
  background: var(--nu-white); border-radius: 22px; box-shadow: var(--nu-cartao-sombra); overflow: hidden;
  font-variant-numeric: tabular-nums;
}
.k1t__cab {
  display: grid; grid-template-columns: var(--k1t-colunas); align-items: center; gap: 12px; height: 44px; padding: 0 22px;
  font-size: 13px; color: var(--nu-gray); font-weight: var(--nu-w-texto); border-bottom: 1px solid var(--nu-cartao-fio);
}
.k1t__dir { text-align: right; }
.k1t__gh { margin: 0; font: inherit; }
.k1t__gb {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; height: 50px; padding: 0 22px;
  border: 0; border-bottom: 1px solid var(--nu-cartao-fio); background: var(--nu-row-hover); color: var(--nu-ink); font: inherit; cursor: pointer; text-align: left;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.k1t__gb:hover { background: #F6EFE5; }
.k1t__gb:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.k1t__gnome { display: flex; align-items: center; gap: 10px; min-width: 0; white-space: nowrap; }
.k1t__gseta { color: var(--nu-gray); flex: none; transition: transform var(--nu-dur-media) var(--nu-ease-saida); }
.k1t__gseta--fechada { transform: rotate(-90deg); }
.k1t__gponto { width: 8px; height: 8px; border-radius: 50%; flex: none; }
.k1t__gtom { font-size: 10px; }
.k1t__gtom--alta { color: var(--nu-green-text); }
.k1t__gtom--queda { color: var(--nu-red-text); }
.k1t__gt { font-size: 15px; font-weight: var(--nu-w-medio); overflow: hidden; text-overflow: ellipsis; }
.k1t__gpct { font-size: 13px; color: var(--nu-gray); }
.k1t__gvalor { font-size: 14px; font-weight: var(--nu-w-medio); white-space: nowrap; }

.k1t__lista { margin: 0; padding: 0; list-style: none; }
.k1t__linha {
  display: grid; grid-template-columns: var(--k1t-colunas); grid-template-areas: 'ativo hoje peso valor'; align-items: center; gap: 12px;
  width: 100%; min-height: 56px; padding: 0 22px; border: 0; border-bottom: 1px solid var(--nu-linha-marcada); background: transparent;
  color: var(--nu-ink); font: inherit; text-align: left; cursor: pointer;
  transition: background-color var(--nu-dur-rapida) var(--nu-ease-cor);
}
.k1t__linha:hover { background: var(--nu-row-hover); }
.k1t__linha:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -3px; }
.k1t__linha--sel, .k1t__linha--sel:hover { background: var(--nu-linha-marcada); box-shadow: inset 3px 0 0 var(--nu-blue); }
.k1t__ativo { grid-area: ativo; display: flex; align-items: center; gap: 12px; min-width: 0; }
.k1t__logo { flex: none; box-shadow: 0 0 0 1px rgba(17, 24, 39, .08); }
.k1t__nomes { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
.k1t__nome { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: var(--nu-w-texto); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.k1t__marca { width: 8px; height: 8px; border-radius: 50%; background: var(--nu-amber-fill); flex: none; box-shadow: 0 0 0 3px rgba(217, 151, 58, .2); }
.k1t__ticker { font-size: 13px; color: var(--nu-gray); white-space: nowrap; }
.k1t__hoje { grid-area: hoje; text-align: right; font-size: 14px; font-weight: var(--nu-w-texto); white-space: nowrap; }
.k1t__hoje small { font-size: 10px; margin-right: 4px; }
.k1t__alta { color: var(--nu-green-text); }
.k1t__queda { color: var(--nu-red-text); }
.k1t__igual { color: var(--nu-gray); }
.k1t__peso { grid-area: peso; display: flex; align-items: center; gap: 10px; font-size: 14px; white-space: nowrap; }
.k1t__barra { position: relative; width: 64px; height: 5px; border-radius: 999px; background: var(--nu-band); flex: none; }
.k1t__barra > span { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; background: var(--nu-ink); }
.k1t__barra > .k1t__barra--atencao { background: var(--nu-amber-fill); }
.k1t__valor { grid-area: valor; text-align: right; font-size: 15px; font-weight: var(--nu-w-texto); white-space: nowrap; }

/* a coluna estreita (a gaveta aberta ao lado, ou o painel do chat): o % sai antes de apertar o nome */
@container k1-tabela (max-width: 620px) {
  .k1t { --k1t-colunas: minmax(0, 1fr) 72px 112px; }
  .k1t__cab span:nth-child(3) { display: none; }
  .k1t__linha { grid-template-areas: 'ativo hoje valor'; }
  .k1t__peso { display: none; }
}
@media (max-width: 1023px) {
  .k1t { border-radius: 20px; }
  .k1t__cab { display: none; }
  .k1t__gb { height: 48px; padding: 0 16px; gap: 8px; }
  .k1t__gnome { gap: 8px; }
  .k1t__gpct { font-size: 12.5px; }
  .k1t__linha {
    grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'ativo valor' 'ativo hoje';
    row-gap: 0; column-gap: 12px; min-height: 60px; padding: 8px 16px;
  }
  .k1t__logo { width: 34px !important; height: 34px !important; }
  .k1t__nome { gap: 7px; }
  .k1t__marca { width: 7px; height: 7px; box-shadow: none; }
  .k1t__ticker { font-size: 12.5px; }
  .k1t__peso { display: none; }
  .k1t__valor { align-self: end; line-height: 1.3; }
  .k1t__hoje { align-self: start; font-size: 12px; line-height: 1.3; }
}
@media (prefers-reduced-motion: reduce) { .k1t__gseta { transition: none; } }
</style>
