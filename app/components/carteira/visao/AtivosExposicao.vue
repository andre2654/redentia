<script setup lang="ts">
import type { CarteiraVisao } from '~/types/carteiraVisao'
import type { CarteiraPosicaoMundo } from '~/types/carteira'
import type { FatiaMundo } from '~/utils/exposicaoNoMundo'
import { brl0, pctTxt } from '~/utils/carteiraVisao'
import { alternarCondicao, criterios, filtrosVazios, type FiltrosAtivos } from '~/utils/filtrosAtivos'
import AtivoIcone from './AtivoIcone.vue'
import AtivosJanela from './AtivosJanela.vue'
import VisaoLenteRiscos from './VisaoLenteRiscos.vue'

const props = defineProps<{
  visao: CarteiraVisao
  posicoes: CarteiraPosicaoMundo[]
  emFoco?: { ticker: string; nome: string; fator: string | null }
  /** o mesmo foco, lido aqui dentro (quem passa o mouse não re-renderiza a lista do pai) */
  emFocoDe?: () => { ticker: string; nome: string; fator: string | null } | undefined
  grupos: { nome: string; classe: string }[]
  contar: (filtros: FiltrosAtivos) => number
  busca: string
}>()
const filtros = defineModel<FiltrosAtivos>({ required: true })
const focoDoAtivo = () => props.emFocoDe?.() ?? props.emFoco
const local = computed(() => filtros.value.local)
const risco = computed(() => filtros.value.risco)
const { mask } = useHiddenValues()
const { vm } = useExposicaoNoMundo(() => props.posicoes)
const abas = [
  { id: 'geral', nome: 'Geral' }, { id: 'mundo', nome: 'Regiões' }, { id: 'riscos', nome: 'Riscos' },
] as const
type Aba = typeof abas[number]['id']
const aba = ref<Aba>()
const conexoes = ref(false)
const rascunho = ref<FiltrosAtivos>(filtrosVazios())
const total = computed(() => props.contar(rascunho.value))
const contarFiltros = (f: FiltrosAtivos) => Number(!!f.classe) + Number(!!f.local) + Number(!!f.risco) + f.condicoes.length
const aplicados = computed(() => contarFiltros(filtros.value))
const secoes = [...new Set(criterios.map(c => c.grupo))]
function marcada(id: Aba) {
  if (id === 'mundo') return !!rascunho.value.local
  if (id === 'riscos') return !!rascunho.value.risco
  return !!rascunho.value.classe || !!rascunho.value.condicoes.length
}
const paleta = ['var(--nu-amber)', 'var(--nu-sage)', 'var(--nu-ink)', 'var(--nu-blue-soft)']
const mapa = computed(() => vm.value.noMapa.map((f,i) => ({ ...f, cor: f.chave === 'BR' ? 'var(--nu-blue)' : paleta[i % paleta.length]! })))
const lugares = computed(() => [...mapa.value, ...vm.value.fora.map(f => ({ ...f, cor: f.tipo === 'sede' ? 'var(--nu-blue-soft)' : 'var(--nu-sand)' }))])
const apontado = ref<string | null>(null)
// Os títulos do Tesouro chegam ao mapa com o nome curto, os demais pelo código.
const regioesDoAtivo = computed(() => {
  const item = focoDoAtivo()
  if (!item || aba.value) return []
  return lugares.value.filter(f => f.tickers.includes(item.ticker) || f.tickers.includes(item.nome))
})
const destaque = computed(() => local.value?.chave ?? regioesDoAtivo.value[0]?.chave ?? null)
const previa = computed(() => apontado.value ?? rascunho.value.local?.chave ?? null)
const regiaoDoAtivo = computed(() => {
  const [f, ...outras] = regioesDoAtivo.value
  return f && !local.value ? f.nome + (outras.length ? ' +' + outras.length : '') : ''
})
const principal = computed(() => local.value ?? lugares.value[0])
const leitura = computed(() => lugares.value.find(f => f.chave === previa.value) ?? lugares.value[0])
const porRotulo = computed(() => {
  const itens = new Map<string, CarteiraPosicaoMundo>()
  for (const p of props.posicoes) {
    itens.set(p.ticker, p)
    if (p.nome && ['TREASURY', 'FIXED_INCOME'].includes(p.classe)) itens.set(p.nome, p)
  }
  return itens
})
// Vencimentos distintos entram na contagem, mas compartilham o mesmo ícone.
const exemplos = computed(() => {
  const unicos = new Map<string, CarteiraPosicaoMundo>()
  for (const rotulo of leitura.value?.tickers ?? []) {
    const p = porRotulo.value.get(rotulo)
    if (!p) continue
    const id = p.classe === 'TREASURY' ? 'TREASURY' : p.ticker
    if (!unicos.has(id)) unicos.set(id, p)
    if (unicos.size === 4) break
  }
  return [...unicos.values()]
})
const riscoDoAtivo = computed(() => !risco.value && !aba.value && props.visao.fatores.find(f => f.chave === focoDoAtivo()?.fator))
const foco = computed(() => props.visao.fatores.find(f => f.chave === risco.value) ?? props.visao.fatores[0])
const maiorRisco = computed(() => Math.max(1, ...props.visao.fatores.map(f => f.pct)))
const temEmpresas = computed(() => props.posicoes.some(p => p.classe === 'STOCK'))
const { vm: cadeia, pendente, falhou: cadeiaFalhou } = useCadeiaDaCarteira(() => props.posicoes)
function abrir(alvo: Aba | 'cadeia') {
  if (alvo === 'cadeia') {
    conexoes.value = true
    return
  }
  rascunho.value = { ...filtros.value, condicoes: [...filtros.value.condicoes] }
  trocar(alvo)
}
function trocar(id: Aba) {
  apontado.value = null
  aba.value = id
}
function aplicar() {
  if (!total.value) return
  filtros.value = rascunho.value
  aba.value = undefined
}
function escolher(f: FatiaMundo) {
  rascunho.value.local = rascunho.value.local?.chave === f.chave ? null : f
  apontado.value = null
}
watch(lugares, lista => {
  for (const f of [filtros.value, rascunho.value]) {
    if (f.local) f.local = lista.find(l => l.chave === f.local?.chave) ?? null
  }
})
defineExpose({ abrir })
</script>

<template>
  <div class="exp" role="group" aria-label="Filtros da lista de ativos">
    <button v-if="lugares.length || vm.pendente" type="button" aria-label="Filtrar por região" class="exp__titulo exp__mundo" :class="{ ativo: local }" aria-haspopup="dialog" @click="abrir('mundo')">
      <span class="exp__globo" aria-hidden="true">
        <CarteiraMundoGlobo v-if="!vm.pendente" mini :fatias="mapa" :ativo="destaque" />
      </span>
      <span class="exp__texto">
        <span>Regiões <i /></span>
        <small v-if="principal" :title="regiaoDoAtivo || principal.nome">{{ regiaoDoAtivo || principal.nome }}<template v-if="!regiaoDoAtivo"> · {{ principal.pctTxt }}</template></small>
      </span>
    </button>
    <button v-if="foco" type="button" aria-label="Filtrar por risco" class="exp__titulo exp__risco" :class="{ ativo: risco }" aria-haspopup="dialog" @click="abrir('riscos')">
      <span class="exp__barras" aria-hidden="true"><i v-for="f in visao.fatores.slice(0,4)" :key="f.chave" :class="{ acento: f.chave === (riscoDoAtivo || foco).chave }" :style="{ height: Math.max(10, f.pct / maiorRisco * 100) + '%' }" /></span>
      <span class="exp__texto">
        <span>Riscos <i /></span>
        <small :title="riscoDoAtivo ? riscoDoAtivo.nome : foco.nome">{{ riscoDoAtivo ? riscoDoAtivo.nome : foco.nome + ' · ' + pctTxt(foco.pct) }}</small>
      </span>
    </button>
    <button class="exp__titulo exp__todos" type="button" aria-haspopup="dialog" :aria-label="aplicados ? 'Filtros ativos, ' + aplicados : 'Abrir filtros dos ativos'" @click="abrir('geral')">
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M2 6h5m4 0h7M2 14h9m4 0h3"/><circle cx="9" cy="6" r="2"/><circle cx="13" cy="14" r="2"/></svg>
      Filtros <b v-if="aplicados">{{ aplicados }}</b>
    </button>
    <button v-if="temEmpresas && !pendente && !cadeiaFalhou && !cadeia.vazia" type="button" class="exp__rel" @click="abrir('cadeia')">Clientes e fornecedores <i /></button>

    <AtivosJanela v-if="aba" titulo="Filtrar ativos" :pagina="aba" @fechar="aba = undefined">
      <template #navegacao>
        <div class="exp__abas doc-opcoes" role="group" aria-label="Escolher grupo de filtros">
          <button v-for="item in abas" :key="item.id" type="button" :aria-pressed="aba === item.id" @click="trocar(item.id)">
            {{ item.nome }}<i v-if="marcada(item.id)" aria-label="Com seleção" />
          </button>
        </div>
      </template>
      <div v-if="aba === 'geral'" class="exp__geral">
        <div role="group" aria-label="Tipo de ativo">
          <h4>Tipo de ativo</h4>
          <div class="exp__opcoes">
            <button type="button" :aria-pressed="!rascunho.classe" @click="rascunho.classe = ''">Todos</button>
            <button v-for="g in grupos" :key="g.classe" type="button" :aria-pressed="rascunho.classe === g.classe" @click="rascunho.classe = rascunho.classe === g.classe ? '' : g.classe">{{ g.nome }}</button>
          </div>
        </div>
        <div v-for="grupo in secoes" :key="grupo" role="group" :aria-label="grupo">
          <h4>{{ grupo }}</h4>
          <div class="exp__opcoes exp__pares">
            <button v-for="c in criterios.filter(o => o.grupo === grupo)" :key="c.id" type="button" :aria-pressed="rascunho.condicoes.includes(c.id)" @click="alternarCondicao(rascunho, c)">
              <span class="exp__check" aria-hidden="true" />{{ c.nome.replace(/ hoje$/, '') }}
            </button>
          </div>
        </div>
      </div>
      <div v-else-if="aba === 'mundo'" v-contexto-chat="{ id: 'carteira:mundo', tipo: 'carteira', rotulo: 'Regiões', texto: vm.frase }">
        <div v-if="leitura && !vm.pendente" class="exp__leitura">
          <div class="exp__mapa" :style="{ '--parcela': leitura.pct + '%' }">
            <CarteiraMundoGlobo :fatias="mapa" :ativo="previa" @ativo="apontado = $event" />
          </div>
          <div class="exp__dado">
            <span>{{ leitura.nome }}</span>
            <b :class="{ extenso: leitura.pctTxt.length > 6 }">{{ leitura.pctTxt }}</b>
            <div class="exp__exemplos" :title="leitura.tickers.join(', ')">
              <span v-if="exemplos.length" class="exp__icones">
                <AtivoIcone v-for="p in exemplos" :key="p.ticker" :ticker="p.ticker" :classe="p.classe" :tamanho="26" />
              </span>
              <small>{{ leitura.tickers.length }} {{ leitura.tickers.length === 1 ? 'ativo' : 'ativos' }}</small>
            </div>
          </div>
        </div>
        <p v-if="vm.pendente" class="exp__nota" role="status">Carregando regiões…</p>
        <p v-else-if="!lugares.length" class="exp__nota">Ainda não há dados de localização.</p>
        <p v-if="lugares.length" class="exp__guia">Escolha uma região</p>
        <button v-for="f in lugares" :key="f.chave" type="button" class="exp__lugar" :aria-pressed="rascunho.local?.chave === f.chave"
          :aria-label="[f.nome, f.pctTxt, mask(brl0(f.valor)), f.tickers.join(', ')].join('. ')" @pointerenter="e => { if (e.pointerType === 'mouse') apontado = f.chave }" @pointerleave="apontado = null"
          @focus="apontado = f.chave" @blur="apontado = null" @click="escolher(f)">
          <span :title="f.tickers.join(', ')"><i :style="{ background: f.cor }" />{{ f.nome }}</span>
          <span :aria-label="f.pctTxt">{{ f.pctInt === 0 && f.pct > 0 ? '<1%' : f.pctTxt }}</span><b>{{ mask(brl0(f.valor)) }}</b>
          <span class="exp__check" aria-hidden="true" />
        </button>
        <p v-if="vm.coberturaTxt" class="exp__nota">{{ vm.coberturaTxt }}</p>
        <p v-if="lugares.length" class="exp__nota">Para ações e FIIs, usamos a origem da receita ou, se faltar esse dado, a sede. Para BDRs usamos o país da empresa e para ETFs, a região do índice.</p>
      </div>
      <VisaoLenteRiscos v-else :visao="visao" :filtro="rascunho.risco" @filtrar="id => rascunho.risco = rascunho.risco === id ? '' : id" />
      <template #acoes>
        <div class="exp__acoes">
          <p v-if="busca" class="exp__buscando">Na busca por “{{ busca }}”</p>
          <button type="button" class="exp__limpar" aria-label="Limpar seleção de filtros" :disabled="!contarFiltros(rascunho)" @click="rascunho = filtrosVazios(); apontado = null">Limpar</button>
          <button type="button" class="exp__aplicar" :disabled="!total" aria-live="polite" @click="aplicar">
            {{ total ? 'Ver ' + total + (total === 1 ? ' ativo' : ' ativos') : 'Nenhum ativo' }}
          </button>
        </div>
      </template>
    </AtivosJanela>
    <AtivosJanela v-if="conexoes" titulo="Clientes e fornecedores" ampla @fechar="conexoes = false">
      <CarteiraCadeia v-if="temEmpresas" :posicoes="posicoes" />
      <p v-if="!pendente && !cadeiaFalhou && cadeia.vazia">Sem relações confirmadas de compra e venda entre as empresas da carteira.</p>
    </AtivosJanela>
  </div>
</template>

<style scoped>
.exp { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 14px; }
.exp button { color: inherit; font: inherit; border: 0; background: transparent; padding: 0; cursor: pointer; }
.exp .exp__titulo, .exp .exp__rel { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; font-weight: 500; border-radius: 12px; background: var(--nu-hn-painel); padding: 4px 14px; }
.exp .exp__todos { color: var(--nu-blue-text); }
.exp__todos b { display: grid; place-items: center; width: 19px; height: 19px; border-radius: 50%; font-size: 12px; color: var(--nu-hn-papel); background: var(--nu-blue-text); }
.exp .exp__mundo { justify-content: flex-start; width: 184px; padding-left: 8px; }
.exp .exp__risco { justify-content: flex-start; width: 230px; }
.exp__texto { min-width: 0; text-align: left; }
.exp__texto > span { display: flex; align-items: center; gap: 8px; }
.exp__texto small { display: block; font-size: 13px; color: var(--nu-hn-cinza); font-weight: 400; white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.exp__texto i, .exp__rel i { width: 7px; height: 7px; border-right: 1.5px solid; border-bottom: 1.5px solid; transform: rotate(45deg); margin-bottom: 4px; }
.exp__globo { flex: none; width: 44px; aspect-ratio: 1; pointer-events: none; }
.exp__barras { display: flex; align-items: end; gap: 2px; height: 23px; width: 26px; flex: none; }
.exp__barras i { height: 6px; width: 5px; background: var(--nu-ink); border-radius: 1px; }
.exp__barras .acento { background: var(--nu-blue); }
.exp .exp__titulo.ativo { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
.exp .exp__rel { color: var(--nu-blue-text); }
.exp .exp__abas.doc-opcoes { width: 100%; flex: none; margin: 0 0 12px; }
.exp .exp__abas.doc-opcoes button { flex: 1; display: flex; justify-content: center; align-items: center; gap: 6px; }
.exp__abas i { background: var(--nu-blue); width: 6px; height: 6px; border-radius: 50%; }
.exp__abas [aria-pressed=true] i { background: currentColor; }
.exp__geral h4 { margin: 0 0 10px; font: 500 16px/1.3 var(--nu-font); }
.exp__geral { display: grid; gap: 24px; padding: 10px 0 14px; }
.exp__opcoes { display: flex; gap: 8px; flex-wrap: wrap; }
.exp__opcoes button { display: inline-flex; gap: 8px; align-items: center; padding: 8px 14px; min-height: 44px; background: var(--nu-hn-painel); border-radius: 10px; }
.exp__opcoes:not(.exp__pares) button { flex: auto; justify-content: center; }
.exp__pares { display: grid; grid-template-columns: 1fr 1fr; }
.exp__pares button { text-align: left; }
.exp__opcoes button[aria-pressed=true], .exp .exp__lugar[aria-pressed=true] { color: var(--nu-blue-text); background: var(--nu-blue-bg); }
.exp__check { flex: none; height: 17px; width: 17px; border-radius: 50%; border: 1.5px solid var(--nu-hn-cinza); display: grid; place-items: center; }
[aria-pressed=true] .exp__check { border-color: var(--nu-blue-text); background: var(--nu-blue-text); }
[aria-pressed=true] .exp__check::after { content: ''; width: 8px; height: 4px; border: solid var(--nu-white); border-width: 0 0 2px 2px; transform: translateY(-1px) rotate(-45deg); }
.exp__acoes { flex: none; display: flex; align-items: center; flex-wrap: wrap; gap: 4px 16px; padding: 14px 0 18px; }
.exp__acoes button { min-height: 46px; border-radius: 12px; font-weight: 500; }
.exp__acoes .exp__limpar { color: var(--nu-blue-text); min-width: 68px; }
.exp__acoes .exp__aplicar { background: var(--nu-blue-text); color: var(--nu-white); min-width: 180px; margin-left: auto; padding: 0 20px; }
.exp__acoes button:disabled { color: var(--nu-hn-cinza); cursor: default; }
.exp__acoes .exp__aplicar:disabled { background: var(--nu-hn-painel); }
.exp__buscando { width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--nu-hn-cinza); margin: 0; font-size: 13px; }
.exp .exp__lugar { width: 100%; border-radius: 9px; align-items: center; text-align: left; }
.exp__lugar > span:first-child { display: flex; align-items: center; gap: 8px; }
.exp__lugar i { width: 8px; height: 8px; flex: none; border-radius: 3px; }
.exp__lugar b { font-weight: 500; text-align: right; }
@media (prefers-reduced-motion: no-preference) {
  .exp button, .exp__check { transition: background-color .18s, color .18s, border-color .18s; }
}
@media (hover:hover) and (pointer:fine) {
  .exp .exp__titulo:hover, .exp .exp__rel:hover, .exp .exp__lugar:hover, .exp__opcoes button:hover { color: var(--nu-blue-text); background: var(--nu-blue-bg); }
  .exp__acoes .exp__aplicar:hover:enabled { background: var(--nu-hn-tinta); }
}
.exp__leitura { display: flex; align-items: center; gap: clamp(16px,6cqi,40px); justify-content: center; padding-block: 10px 6px; }
.exp__mapa { width: min(182px,46%); position: relative; flex: none; }
.exp__mapa::after {
  content: ''; position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
  background: conic-gradient(var(--nu-blue) var(--parcela), var(--nu-hn-fio) 0);
  mask: radial-gradient(closest-side, transparent 88%, black 89% 99%, transparent),
    repeating-conic-gradient(black 0deg 2.35deg, transparent 2.35deg 3.6deg);
  mask-composite: intersect;
}
.exp__dado { width: min(45%, 200px); font-size: 17px; overflow-wrap: anywhere; }
.exp__dado b { display: block; font: 300 clamp(46px,14cqi,72px)/1.08 var(--nu-hn-serifa); letter-spacing: -.04em; margin: 4px 0 10px; }
.exp__dado b.extenso { font-size: clamp(26px,7cqi,36px); }
.exp__exemplos, .exp__icones { display: flex; align-items: center; }
.exp__exemplos { flex-wrap: wrap; gap: 4px 10px; }
.exp__exemplos small { color: var(--nu-hn-cinza); font-size: 14px; }
.exp__icones .aic { box-shadow: 0 0 0 2px var(--nu-hn-papel); }
.exp__icones .aic + .aic { margin-left: -6px; }
.exp__guia, .exp__nota { margin: 13px 0 2px; color: var(--nu-hn-cinza); font-size: 14px; }
.exp__guia { margin-top: 20px; color: var(--nu-hn-tinta); font-weight: 500; }
.exp .exp__lugar { display: grid; grid-template-columns: minmax(0,1fr) auto minmax(112px,auto) 18px; gap: 12px; font-size: 15px; padding: 9px 8px; min-height: 46px; }

@container leitura (max-width: 420px) {
  .exp__dado { font-size: 15px; }
  .exp__exemplos small { font-size: 13px; }
  .exp__icones .aic { width: 21px; height: 21px; }
  .exp__icones .aic + .aic { margin-left: -5px; }
  .exp .exp__lugar { grid-template-columns: minmax(0,1fr) auto minmax(83px,auto) 18px; gap: 8px; font-size: 14px; padding-inline: 4px; }
  .exp__lugar span:nth-child(2) { text-align: right; }
}
@container leitura (max-width: 480px) {
  .exp .exp__abas.doc-opcoes button { font-size: 14px; padding: 6px; }
  .exp__opcoes button { padding: 8px 11px; font-size: 14px; }
  .exp__geral { gap: 20px; }
  .exp__opcoes:not(.exp__pares) button { flex: auto; padding-inline: 9px; }
  .exp__pares button { padding-inline: 8px; gap: 6px; }
  .exp__acoes .exp__aplicar { flex: 1; min-width: 0; }
}
@container leitura (max-width: 345px) {
  .exp__pares button { font-size: 13px; }
  .exp__opcoes:not(.exp__pares) button { font-size: 13px; padding-inline: 6px; }
  .exp__opcoes { gap: 6px; }
}
@container ativos (max-width: 1020px) {
  .exp .exp__mundo, .exp .exp__risco { flex: 1 1 0; min-width: 0; }
}
@container ativos (max-width: 575px) {
  .exp { gap: 6px; }
  .exp .exp__titulo { padding: 6px 8px; gap: 6px; min-height: 64px; }
  .exp .exp__mundo { padding-inline: 2px; }
  .exp .exp__risco { flex: .95 1 0; }
  .exp__globo { width: 38px; }
  .exp__barras { display: none; }
  .exp__texto small { font-size: 12px; white-space: normal; line-height: 1.25; margin-top: 2px; text-wrap: balance; }
  .exp .exp__risco { padding-inline: 6px; }
  .exp .exp__todos { flex: none; }
}
@container ativos (max-width: 390px) {
  .exp .exp__todos { position: relative; flex-direction: column; gap: 1px; font-size: 12px; }
  .exp__todos b { position: absolute; right: -3px; top: -4px; }
  .exp .exp__mundo { gap: 2px; }
}
</style>
