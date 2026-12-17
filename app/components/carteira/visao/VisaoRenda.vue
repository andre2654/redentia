<script setup lang="ts">
import AtivosJanela from './AtivosJanela.vue'
import VisaoRelatorio from './VisaoRelatorio.vue'
import type { CarteiraHeatmapVM } from '~/types/carteira'
import type { CarteiraVisao } from '~/types/carteiraVisao'
import { brl2, cobertura, pctTxt } from '~/utils/carteiraVisao'
import { diaMes, nomeDoMes } from '~/utils/impostoVisao'
import { agoraEmSP } from '~/utils/pregao'

const props = defineProps<{ visao: CarteiraVisao; total?: number | null; heatmap?: CarteiraHeatmapVM | null }>()
const { mask, hidden } = useHiddenValues()
const moeda = (v: number) => mask(brl2(v)).replace(' ', '\u00a0')
const fonte = computed(() => {
  const texto = r.value?.rendeuFonte ?? ''
  return hidden.value ? texto.replace(/R\$\s?\d[\d.,]*(?:\s+(?:milhões|milhão|mil)\b)?/gi, 'R$ ••••') : texto
})
const r = computed(() => props.visao.renda)
const recebido = computed(() => props.total ?? r.value?.caiu)
const banco = computed(() => props.visao.conexoes.find(c => c.estado !== 'caida' && (c.fontes.includes('cartao') || c.fontes.includes('transacoes')))?.instituicao)
const cob = computed(() => cobertura(r.value))
// A régua termina em 100% dos gastos. Os rótulos preservam eventuais excedentes.
const simulada = computed(() => {
  const mes = r.value
  if (!mes?.gastoMedio || mes.rendeu <= 0) return null
  return (mes.caiu + mes.rendeu) / mes.gastoMedio * 100
})
const mesesLongos = Array.from({ length: 12 }, (_, i) => nomeDoMes('2000-' + String(i + 1).padStart(2, '0')))
const nome = (mes: string) => mesesLongos.find(n => n.startsWith(mes)) ?? mes
const periodoGastos = computed(() => {
  const com = meses.value.filter(m => m.gasto != null).slice(-3)
  return com.length > 1 ? 'de ' + com[0]!.nome + ' a ' + com.at(-1)!.nome : com.length ? 'de ' + com[0]!.nome : 'dos últimos meses'
})

// O total anual pode vir mesmo quando a série é mais curta ou está indisponível.
const meses = computed(() => {
  const lista = r.value?.meses ?? []
  const max = Math.max(.01, ...lista.map(m => m.renda))
  return lista.map(m => ({ ...m, nome: nome(m.mes), altura: 100 * m.renda / max }))
})
const empilhado = computed(() => meses.value.some(m => m.porClasse))
const escolha = ref('')
const apontado = ref<number | null>(null)
const escolhido = computed(() => meses.value.find(m => m.mes === escolha.value))
const leitura = computed(() => apontado.value == null ? null : meses.value[apontado.value])
const hoje = agoraEmSP().iso.slice(0, 10)
const agenda = computed(() => [...(r.value?.marcados ?? [])].sort((a, b) => a.data.localeCompare(b.data)))
const proximo = computed(() => agenda.value.find(p => p.data >= hoje))
const tituloAgenda = computed(() => {
  const mes = agenda.value[0]?.data.slice(0, 7) ?? hoje.slice(0, 7)
  return agenda.value.some(p => !p.data.startsWith(mes)) ? 'Agenda de pagamentos' : 'Agenda de ' + nomeDoMes(mes)
})
const previsto = computed(() => agenda.value.reduce((s, p) => s + p.valor, 0))
const subtotal = computed(() => moeda(escolhido.value?.renda ?? previsto.value))
const linhas = computed(() => {
  if (escolhido.value) return (escolhido.value.pagamentos ?? []).map(p => ({ ...p, ativo: p.ticker }))
  return agenda.value.map(p => ({ ...p, ativo: p.tickers.join(', '), classe: null }))
})
const porClasse = computed(() => {
  if (escolhido.value) return escolhido.value.porClasse
  if (!agenda.value.length || agenda.value.some(p => !p.porClasse)) return
  return agenda.value.reduce((s, p) => ({ fii: s.fii + p.porClasse!.fii, acoes: s.acoes + p.porClasse!.acoes }), { fii: 0, acoes: 0 })
})
const ano = computed(() => props.heatmap?.years[0])
const abas = computed(() => [
  ...(ano.value ? [{ id: 'meses', nome: 'Mês a mês' }] : []),
  ...(r.value ? [{ id: 'pagamentos', nome: 'Pagamentos' }, { id: 'gastos', nome: 'Gastos' }] : []),
])
const aba = ref('')
function abrir(id: string, mes = '') {
  if (!abas.value.some(a => a.id === id)) return
  escolha.value = mes
  aba.value = id
}
defineExpose({ abrir })
const pedido = useState('carteira:renda:foco', () => 0)
watch(pedido, () => abrir('pagamentos'))
</script>

<template>
  <div class="renda">
    <div class="renda__ganho"><slot /></div>
    <div v-if="recebido != null" id="renda" class="renda__grade">
      <div class="renda__resumo">
        <p>Proventos recebidos {{ total != null ? 'em 12 meses' : 'em ' + r?.mesFechado }}</p>
        <strong class="renda__valor" :style="{ '--digitos': moeda(recebido).length }">{{ moeda(recebido) }}</strong>
        <p v-if="r && cob != null" class="renda__cobertura">
          Em {{ r.mesFechado }}, cobriram <b>{{ pctTxt(cob) }}</b> do gasto médio.
        </p>
        <p v-if="proximo" class="renda__proximo">Próximo pagamento em {{ diaMes(proximo.data) }} · <b>{{ moeda(proximo.valor) }}</b></p>
      </div>
      <div v-if="meses.length" class="renda__evolucao">
        <figure class="renda__serie">
          <figcaption>
            <span>{{ leitura ? 'Em ' + leitura.nome : 'Proventos por mês' }}</span>
            <b v-if="leitura">{{ moeda(leitura.renda) }}</b>
          </figcaption>
          <div class="renda__grafico" @pointerleave="apontado = null">
            <button v-for="(m, i) in meses" :key="m.mes" type="button"
              :aria-label="m.nome + ', ' + moeda(m.renda)" aria-haspopup="dialog"
              :class="{ ativo: leitura === m }" @pointerenter="($event.pointerType === 'mouse') && (apontado = i)"
              @focus="apontado = i" @blur="apontado = null" @click="abrir('pagamentos',m.mes); apontado = null">
              <span class="renda__trilho">
                <span class="renda__barra" :class="{ vazia: !m.renda }" :style="{ height: m.altura + '%' }">
                  <i v-if="m.porClasse && m.renda" class="fii" :style="{ height: m.porClasse.fii / m.renda * 100 + '%' }" />
                </span>
              </span>
              <span>{{ m.mes }}</span>
            </button>
          </div>
          <div v-if="empilhado" class="renda__tipos">
            <span><i class="fii" />Fundos imobiliários <b v-if="leitura?.porClasse">{{ moeda(leitura.porClasse.fii) }}</b></span>
            <span><i class="acoes" />Ações <b v-if="leitura?.porClasse">{{ moeda(leitura.porClasse.acoes) }}</b></span>
          </div>
        </figure>
      </div>
    </div>
    <div v-if="abas.length" class="renda__rodape">
      <p v-if="ano" id="pnl" class="renda__retorno">
        Retorno em {{ ano.y }} <b :class="{ negativo: ano.anoNeg }">{{ ano.ano }}</b>
        <span>Com proventos</span>
      </p>
      <button type="button" class="renda__acao" aria-label="Ver detalhes do resultado" aria-haspopup="dialog" @click="abrir(abas[0]!.id)">
        Ver detalhes
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3h5v5M17 3l-6 6M8 17H3v-5m6-1-6 6"/>
        </svg>
      </button>
    </div>
    <AtivosJanela v-if="aba" titulo="Meu resultado" :pagina="aba" @fechar="aba = ''">
      <template #navegacao>
        <div v-if="abas.length > 1" class="doc-opcoes renda__abas" role="group" aria-label="Detalhes do resultado">
          <button v-for="a in abas" :key="a.id" type="button" :aria-pressed="aba === a.id" @click="aba = a.id">{{ a.nome }}</button>
        </div>
      </template>
      <VisaoRelatorio v-if="aba === 'meses' && heatmap" :heatmap="heatmap" :renda="r" @pagamentos="abrir('pagamentos', $event)" />
      <div v-else-if="aba === 'pagamentos' && r" id="pagamentos" class="renda__lista" :aria-label="escolhido ? 'Recebido em ' + escolhido.nome : tituloAgenda" role="region">
        <select v-if="meses.length" v-model="escolha" aria-label="Ver agenda ou pagamentos de um mês">
          <option value="">{{ agenda.length ? tituloAgenda : 'Agenda de pagamentos' }}</option>
          <option v-for="m in [...meses].reverse()" :key="m.mes" :value="m.mes">Recebidos em {{ m.nome }}</option>
        </select>
        <div :key="escolha" class="renda__extrato" aria-live="polite">
          <p v-if="escolhido || agenda.length" class="renda__subtotal">
            <strong :style="{ '--digitos': subtotal.length }">{{ subtotal }}</strong>
            <span v-if="!escolhido">{{ proximo ? 'previstos' : 'em previsões anteriores' }}</span>
          </p>
          <p v-if="!escolhido && agenda.length && r.legendaPrevisao" class="renda__previsao">{{ r.legendaPrevisao }}</p>
          <div v-if="porClasse" class="renda__tipos">
            <span><i class="fii" />Fundos imobiliários {{ moeda(porClasse.fii) }}</span>
            <span><i class="acoes" />Ações {{ moeda(porClasse.acoes) }}</span>
          </div>
          <ul v-if="linhas.length">
            <li v-for="(p,i) in linhas" :key="i" :class="{ proximo: !escolhido && p.data === proximo?.data }">
              <time :datetime="p.data">{{ diaMes(p.data) }}</time>
              <span><i v-if="p.classe" :class="p.classe" />{{ p.ativo }}</span>
              <b>{{ moeda(p.valor) }}</b>
            </li>
          </ul>
          <p v-else-if="!escolhido">Nenhum pagamento previsto por enquanto.</p>
          <p v-else-if="!escolhido.renda">Nenhum pagamento recebido neste mês.</p>
          <p v-else-if="!porClasse">Só temos o total deste mês.</p>
        </div>
      </div>
      <div v-else-if="aba === 'gastos' && r" class="renda__detalhe">
        <section v-if="r && (cob != null || r.rendeu > 0)" class="vrd__fonte" aria-labelledby="renda-cobertura">
          <template v-if="cob != null && r.gastoMedio">
            <div class="renda__cab">
              <h3 id="renda-cobertura">A renda cobriu <em>{{ pctTxt(cob) }}</em> dos gastos</h3>
              <span>Gasto médio <b>{{ moeda(r.gastoMedio) }}</b></span>
            </div>
            <div class="renda__regua" aria-hidden="true">
              <i :style="{ width: Math.min(100, cob) + '%' }" />
              <i v-if="simulada" :style="{ width: Math.max(0, Math.min(100, simulada) - Math.min(100, cob)) + '%' }" />
            </div>
            <dl class="renda__chaves">
              <div>
                <dt>Recebido em {{ r.mesFechado }}</dt>
                <dd>{{ moeda(r.caiu) }}</dd>
              </div>
              <div v-if="simulada != null">
                <dt tabindex="0" class="renda__origem">Rendimento investido<span v-if="fonte">{{ fonte }}</span></dt>
                <dd>≈ {{ moeda(r.rendeu) }}</dd>
              </div>
              <div v-if="r.gastoMedio > r.caiu" class="renda__faltou">
                <dt>Gastos não cobertos</dt>
                <dd>{{ moeda(r.gastoMedio - r.caiu) }}</dd>
              </div>
            </dl>
            <p v-if="simulada != null" class="renda__hipotese">Se o rendimento investido caísse na conta, a renda cobriria <b>{{ pctTxt(simulada) }}</b> dos gastos.</p>
          </template>
          <template v-else>
            <h3 id="renda-cobertura">Quanto rendeu sem cair na conta?</h3>
            <p>Estimativa de {{ r.mesFechado }} · <b>{{ moeda(r.rendeu) }}</b></p>
          </template>
          <p class="renda__metodo">
            <template v-if="cob != null">Média {{ periodoGastos }}, sem faturas, transferências entre suas contas e aplicações.</template>
            <span v-if="r.rendeu > 0 && fonte && cob == null">{{ fonte }}</span>
          </p>
        </section>
        <template v-if="r && cob == null">
          <p v-if="banco" class="renda__espera">Os gastos do {{ banco }} entram na próxima atualização.</p>
          <NuLinkSeta v-else to="/conta#open-finance">Conectar banco para comparar com meus gastos</NuLinkSeta>
        </template>
      </div>
    </AtivosJanela>
  </div>
</template>

<style scoped>
.renda { background: var(--nu-hn-painel); border-radius: 14px; color: var(--nu-hn-cinza); font: 400 15px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; }
.renda__ganho { color: var(--nu-hn-tinta); }
.renda__ganho > :deep(.ctr__nota) { padding: var(--espaco); }
.renda__serie, .renda__resumo p, .renda__lista :where(p,ul,h3), .renda__detalhe :where(p,h3) { margin: 0; padding: 0; }
.renda__grade b, .renda__lista b, .renda__detalhe b, .renda__rodape b { font-weight: 550; color: var(--nu-hn-tinta); }
.renda__grade { padding: 6px var(--espaco) 14px; display: grid; grid-template-columns: minmax(0,.9fr) minmax(0,1fr); align-items: center; gap: 18px clamp(26px,5cqi,68px); }
.renda__resumo, .renda__evolucao { container: recebido / inline-size; }
.renda__valor { display: block; margin: 10px 0 0; font: 300 min(clamp(34px,10cqi,52px),calc(176cqi / var(--digitos)))/1.05 var(--nu-hn-serifa); color: var(--nu-hn-tinta); letter-spacing: -.04em; white-space: nowrap; }
.renda__resumo .renda__cobertura { margin-top: 12px; text-wrap: pretty; }
.renda__resumo .renda__proximo { margin-top: 8px; text-wrap: pretty; }
.renda__rodape { display: flex; align-items: center; gap: 8px 16px; margin-inline: var(--espaco); padding-block: 4px calc(var(--espaco) - 10px); }
.renda__retorno { margin: 0; }
.renda__retorno b { color: var(--nu-green-text); margin-left: 3px; white-space: nowrap; }
.renda__retorno b.negativo { color: var(--nu-red-text); }
.renda__retorno span::before { content: ' · '; }
.renda__acao { display: flex; flex: none; align-items: center; gap: 8px; min-height: 44px; margin-left: auto; padding: 0; border: 0; background: transparent; color: var(--nu-blue-text); cursor: pointer; font: 500 15px/1.4 var(--nu-font); }
.renda .renda__abas.doc-opcoes { flex: none; width: 100%; flex-wrap: nowrap; }
.renda .renda__abas.doc-opcoes button { flex: 1 0 auto; padding-inline: 3px; }
.renda__lista select { margin-top: 14px; border: 0; background: none; min-height: 44px; padding: 0; font: 500 15px var(--nu-font); color: var(--nu-blue-text); cursor: pointer; }
.renda__detalhe { container: secao / inline-size; margin-top: 16px; }
.renda__acao:hover { text-decoration: underline; text-underline-offset: 4px; }
.renda__detalhe, .renda__lista { color: var(--nu-hn-cinza); }
@container leitura (max-width: 360px) { .renda .renda__abas.doc-opcoes button { font-size: 13px; } }
@container secao (max-width: 720px) {
  .renda__rodape, .renda__acao { font-size: 14px; }
  .renda__rodape { gap: 8px; padding-bottom: 12px; }
}
@container secao (max-width: 500px) {
  .renda__retorno span { display: block; }
  .renda__retorno span::before { content: none; }
}
@container secao (max-width: 330px) {
  .renda__acao { gap: 4px; }
  .renda__acao svg { display: none; }
}
.renda figcaption, .renda__subtotal { display: flex; align-items: baseline; justify-content: space-between; gap: 4px 12px; flex-wrap: wrap; }
.renda__grafico { display: flex; margin-top: 12px; gap: 2px; }
.renda__grafico button { display: grid; flex: 1; min-width: 0; justify-items: center; gap: 7px; background: none; padding: 0; border: none; color: inherit; cursor: pointer; font: 500 14px/1.4 var(--nu-font); border-radius: 5px; }
.renda__trilho { display: grid; width: min(70%,53px); height: clamp(48px,13cqi,76px); align-items: end; }
.renda__barra { position: relative; width: 100%; background: var(--nu-blue); border-radius: 3px; overflow: hidden; mask: repeating-linear-gradient(90deg,#000 0 5px,transparent 5px 8px); transform-origin: bottom; }
.renda__barra.vazia { background: var(--nu-hn-fio-2); min-height: 2px; }
.renda__barra i { position: absolute; inset: auto 0 0; }
.renda__serie .renda__tipos { display: grid; grid-template-columns: 1.5fr 1fr; gap: 8px; }
.renda__serie .renda__tipos b { display: block; margin-top: 3px; }
.renda__grafico:has(.ativo) button:not(.ativo) .renda__barra { opacity: .36; }
.renda__grafico .ativo { color: var(--nu-blue-text); }
.renda__tipos { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 12px; font-size: 14px; }
.renda :is(.renda__tipos,li) i { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 7px; }
.fii { background: var(--nu-alloc-fii); }
.acoes { background: var(--nu-alloc-stock); }
.renda__lista { container: agenda / inline-size; border-radius: 8px; }

.renda .renda__subtotal { justify-content: flex-start; margin: 4px 0 12px; }
.renda__subtotal strong { color: var(--nu-hn-tinta); font: 300 min(clamp(30px,9cqi,44px),calc(170cqi / var(--digitos)))/1.1 var(--nu-hn-serifa); letter-spacing: -.035em; }
.renda ul { list-style: none; margin-top: 10px; }
.renda li { display: grid; grid-template-columns: 48px 1fr auto; gap: 4px 12px; align-items: baseline; padding: 11px 0; color: var(--nu-hn-tinta); font-size: 16px; overflow-wrap: anywhere; }
.renda time { font-size: 15px; color: var(--nu-hn-cinza); }
.renda .proximo time { color: var(--nu-blue-text); font-weight: 600; }
.renda .proximo time::after { content: 'Próximo'; display: block; font-size: 12px; }
.renda .renda__espera { margin-top: 8px; }
@container recebido (max-width: 340px) {
  .renda__serie figcaption { font-size: 14px; }
}
.renda__extrato { margin-top: 6px; }
.renda .renda__previsao { margin: 0 0 14px; color: var(--nu-hn-cinza-2); font-size: 14px; line-height: 1.45; }

.vrd__fonte { margin-top: 4px; }
.vrd__fonte h3 { font: 300 clamp(26px,3cqi,36px)/1.08 var(--nu-hn-serifa); letter-spacing: -.035em; }
.renda__cab { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 10px; }
.renda__regua { display: flex; height: 24px; background: var(--nu-hn-fio); margin-block: 18px; mask: repeating-linear-gradient(90deg,#000 0 5px,transparent 5px 8px); border-radius: 3px; }
.renda__regua i { background: var(--nu-blue); }
.renda__regua i + i { background: var(--nu-alloc-fii); }
.renda__chaves { display: flex; flex-wrap: wrap; gap: 16px 5cqi; margin: 0; }
.renda__chaves div { display: grid; gap: 3px; }
.renda__chaves dt::before { content: ''; display: inline-block; width: 9px; height: 9px; background: var(--nu-blue); border-radius: 3px; margin-right: 7px; }
.renda__chaves div:nth-child(2) dt::before { background: var(--nu-alloc-fii); }
.renda__chaves .renda__faltou dt::before { display: none; }
.renda__chaves .renda__faltou { margin-left: auto; text-align: right; }
.renda__chaves dd { margin: 0; font-size: 18px; font-weight: 500; color: var(--nu-hn-tinta); }
.renda__cab em { font-style: normal; color: var(--nu-blue-text); }
.renda .renda__hipotese { margin-top: 18px; color: var(--nu-hn-tinta); }
.renda .renda__metodo { margin-top: 6px; font-size: 13px; }
.renda__origem { position: relative; cursor: help; text-decoration: underline dotted; text-underline-offset: 4px; }
.renda__origem span { display: none; position: absolute; bottom: calc(100% + 8px); left: 0; padding: 12px 14px; border-radius: 10px; background: var(--nu-hn-tinta); color: white; width: min(280px,80vw); font-size: 14px; z-index: 1; }
.renda__origem:focus span { display: block; }
@media (hover:hover) { .renda__origem:hover span { display: block; } }
.renda__metodo span { display: block; max-width: 82ch; }
@container secao (max-width: 720px) {
  .renda__grade { grid-template-columns: minmax(0,1fr); gap: 18px; padding-block: 12px 8px; }
  .renda__chaves { display: grid; gap: 10px; }
  .renda__chaves div { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 3px 10px; }
  .renda__chaves .renda__faltou { margin: 0; text-align: left; }
  .renda__chaves dd { font-size: 15px; }
  .renda__chaves dt { font-size: 14px; }
  .renda__chaves dd { margin-left: auto; }
  .renda__resumo { font-size: 14px; }
  .renda li { padding-block: 9px; }
}
@container recebido (max-width: 490px) {
  .renda__grafico:has(button:nth-child(7)) { display: grid; grid-template-columns: repeat(6,1fr); row-gap: 14px; }
}
@container agenda (max-width: 350px) {
  .renda li { gap: 4px 7px; font-size: 14px; }
}
@media (prefers-reduced-motion: no-preference) {
  .renda__barra { transition: opacity .2s; animation: subir .55s var(--nu-ease-saida) both; }
  .renda__extrato { animation: entrar .28s var(--nu-ease-saida); }
}
@keyframes subir { from { transform: scaleY(0); } }
@keyframes entrar { from { opacity: .3; transform: translateY(4px); } }
</style>
