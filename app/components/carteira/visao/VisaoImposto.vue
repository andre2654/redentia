<script setup lang="ts">
import AtivosJanela from './AtivosJanela.vue'
import AtivoIcone from './AtivoIcone.vue'
import VendasMensais from './VendasMensais.vue'
import type { ImpostoVisao, MesHistorico, PosicaoVisao } from '~/types/carteiraVisao'
import { diaMes, gruposDoMes, linhaDoGrupo, linhaDosPrejuizos, partesDosPrejuizos, linhaDoMesAnterior, mascararNota, mesEAno, mesesEmOrdem, nomeDoMes, quantidadeDaOperacao, textoDoGrupo } from '~/utils/impostoVisao'
import { brl2 } from '~/utils/carteiraVisao'

// as posições: os grupos que a pessoa tem e não vendeu no mês também aparecem, com a regra de cada um
const props = defineProps<{ imposto: ImpostoVisao; dadosDe: string | null; posicoes?: PosicaoVisao[] }>()
const { mask, hidden } = useHiddenValues()
const fmt = (v: number) => mask(brl2(v)).replace(' ', '\u00a0')
const daNota = (t: string) => (hidden.value ? mascararNota(t) : t)

const atual = computed(() => props.imposto.mesAtual)
const nome = computed(() => nomeDoMes(atual.value.mes))
// 08/11, o dono pediu menos texto: o mês anterior só aparece quando pede ação (o DARF a pagar, ou
// o custo que falta); "outubro ficou isento, com R$ 8 em vendas" era ruído
const sub = computed(() => {
  if (props.dadosDe) return `Os dados são de ${props.dadosDe}: as vendas depois disso ainda não chegaram.`
  const ma = props.imposto.mesAnterior
  const pedeAcao = (ma.darf.valor ?? 0) > 0 || ma.grupos.some((g) => g.vendido > 0 && !g.custoConhecido && g.impostoEstimado == null && g.grupo !== 'cripto')
  return pedeAcao ? linhaDoMesAnterior(ma, fmt) : ''
})
const grupos = computed(() => (props.dadosDe ? [] : gruposDoMes(atual.value, props.posicoes ?? []).map((g) => {
  const l = linhaDoGrupo(g, atual.value.mes, fmt)
  // ações sem venda: a barra e o "R$ 20 mil livres" já dizem tudo, a frase repetia
  return { g, l, texto: g.grupo === 'acoes' && g.vendido <= 0 ? '' : textoDoGrupo(g, l, fmt, daNota) }
})))
// 08/11, o dono pediu mais "clean": o grupo que teve venda (e as ações, pela isenção) fica na linha
// inteira; o que não teve vira um bloco pequeno, lado a lado, com a regra em poucas palavras
const completos = computed(() => grupos.value.filter(({ g }) => g.grupo === 'acoes' || g.vendido > 0))
const compactos = computed(() => grupos.value.filter(({ g }) => !(g.grupo === 'acoes' || g.vendido > 0)))
const partesPrej = computed(() => (props.dadosDe ? [] : partesDosPrejuizos(atual.value)))
const ressalvaPrej = computed(() => props.imposto.historico.some((h) => h.selo === 'custo_desconhecido'))
// os grupos sem venda numa linha só: 'FII e ETF sem vendas no mês. Renda fixa com o imposto retido na fonte.'
const resto = computed(() => {
  const nomes = compactos.value.filter(({ g }) => g.grupo !== 'rf').map(({ l }) => l.nome)
  const partes: string[] = []
  if (nomes.length) partes.push(`${nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0]} sem vendas no mês.`)
  if (compactos.value.some(({ g }) => g.grupo === 'rf')) partes.push('Renda fixa com o imposto retido na fonte.')
  return partes.join(' ')
})
const prejuizos = computed(() => (props.dadosDe ? '' : linhaDosPrejuizos(atual.value, fmt, ressalvaPrej.value)))
const darf = computed(() => {
  const d = atual.value.darf
  return !props.dadosDe && d.valor != null && d.valor > 0 ? { valor: d.valor, vence: d.vence, codigo: d.codigo } : null
})

/* ————— os últimos 12 meses ————— */
const meses = computed(() => mesesEmOrdem(props.imposto.historico))
const selecionado = ref('')
const mesAberto = computed(() => meses.value.find(m => m.mes === selecionado.value)
  ?? meses.value.find(m => m.mes === atual.value.mes) ?? meses.value.at(-1))
/** a linha de baixo da operação: a quantidade (quando diz algo) e o nome */
const subDaOperacao = (o: MesHistorico['operacoes'][number]) =>
  [quantidadeDaOperacao(o), o.nome && o.nome !== o.ticker ? o.nome : null].filter(Boolean).join(' · ')

const pendencias = computed(() => completos.value.filter(({ l }) => l.semCusto))
const acoes = computed(() => completos.value.find(({ g }) => g.grupo === 'acoes' && g.isencao))
const nomeGrupo = (nome: string) => nome === 'FII' ? 'Fundos imobiliários' : nome === 'ETF' ? 'Fundos de índice' : nome
const motivo = computed(() => {
  const tributados = completos.value.filter(({ g }) => g.grupo !== 'rf' && (g.impostoEstimado ?? 0) > 0)
  if (!tributados.length) return ''
  const grupos = tributados.map(({ l }) => nomeGrupo(l.nome).toLowerCase()).join(' e ')
  const unico = tributados.length === 1 ? tributados[0]!.g : null
  if (unico?.lucro && unico.lucro > 0 && unico.custoConhecido) return `Sobre o lucro de ${fmt(unico.lucro)} em ${grupos}.`
  return `Sobre o lucro em ${grupos}.`
})
const resumo = computed(() => {
  if (props.dadosDe) return 'Atualização pendente'
  if (darf.value) return fmt(darf.value.valor)
  if (pendencias.value.length) return 'Falta o preço de compra'
  if (completos.value.some(({ g }) => g.vendido > 0 && g.grupo !== 'rf' && g.impostoEstimado == null)) return 'A conferir'
  return 'Sem imposto até agora'
})
const temCalculo = computed(() => !!(grupos.value.length || partesPrej.value.length || darf.value))
const temRegua = computed(() => acoes.value?.l.barra?.tipo === 'isencao')
const aba = ref<'calculo' | 'operacoes' | null>(null)
function abrir(destino: 'calculo' | 'operacoes', mes?: string) {
  if (mes) selecionado.value = mes
  if (destino === 'operacoes' && mesAberto.value) aba.value = 'operacoes'
  else if (temCalculo.value) aba.value = 'calculo'
  else if (mesAberto.value) aba.value = 'operacoes'
}
defineExpose({ abrir })
</script>

<template>
  <section class="vim" aria-labelledby="vim-titulo" data-clarity-mask="true">
    <h2 id="vim-titulo" class="doc-titulo">Tenho imposto a pagar?</h2>
    <div class="vim__resumo">
      <div class="vim__grade">
        <div class="vim__resposta">
          <p>Imposto estimado em {{ nome }}</p>
          <div class="vim__principal">
            <strong :class="{ valor: darf }" :style="{ '--digitos': resumo.length }">{{ resumo }}</strong>
            <time v-if="darf?.vence" :datetime="darf.vence">Vence em {{ diaMes(darf.vence) }}</time>
          </div>
          <p v-if="darf && motivo">{{ motivo }}</p>
          <p v-else-if="!dadosDe && !darf && !completos.some(({g}) => g.vendido > 0)">Nenhuma venda registrada até agora.</p>
          <p v-for="{ g, l } in pendencias" :key="g.grupo">
            <template v-if="darf">Falta o preço de compra · </template>{{ g.semCusto?.join(', ') || nomeGrupo(l.nome) }}
          </p>
          <p v-if="sub">{{ sub }}</p>
        </div>
        <div v-if="acoes && acoes.l.barra?.tipo === 'isencao'" class="vim__limite">
          <div class="vim__linha"><span>Vendas de ações</span><b>{{ acoes.l.direita }}</b></div>
          <div class="vim__regua" aria-hidden="true"><span :style="{ width: acoes.l.barra.pct + '%' }" /></div>
          <p v-if="acoes.l.barra.passou">As vendas passaram do limite de isenção.</p>
          <p v-else-if="acoes.g.cabeAinda != null && acoes.g.vendido > 0">{{ acoes.g.cabeAinda > 0 ? 'Restam ' + fmt(acoes.g.cabeAinda) + ' até o limite de isenção.' : 'Limite de isenção atingido.' }}</p>
          <p v-else>Limite de isenção do mês</p>
        </div>
        <VendasMensais v-if="mesAberto" class="vim__vendas" :class="{ dupla: temRegua }"
          :meses="meses" :selecionado="mesAberto" @escolher="abrir('operacoes', $event)" />
      </div>
      <footer v-if="temCalculo || mesAberto">
        <p v-if="darf">Código do DARF <b>{{ darf.codigo }}</b></p>
        <button type="button" class="vim__abrir" aria-haspopup="dialog" aria-label="Ver detalhes do imposto" @click="abrir('calculo')">
          Ver detalhes
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 3h5v5M17 3l-6 6M8 17H3v-5m6-1-6 6"/>
          </svg>
        </button>
      </footer>
    </div>

    <AtivosJanela v-if="aba" titulo="Meu imposto" :pagina="aba" :class="{ 'vim__operacoes': aba === 'operacoes' }" @fechar="aba = null">
      <template #navegacao>
        <div v-if="temCalculo && mesAberto" class="doc-opcoes vim__abas" role="group" aria-label="Detalhes do imposto">
          <button type="button" :aria-pressed="aba === 'calculo'" @click="abrir('calculo')">Estimativa</button>
          <button type="button" :aria-pressed="aba === 'operacoes'" @click="abrir('operacoes')">Operações</button>
        </div>
      </template>
      <div v-if="aba === 'calculo'" id="calculo-imposto" class="vim__calculo">
        <div class="vim__total">
          <p>Estimativa de {{ mesEAno(atual.mes) }}</p>
          <strong>{{ resumo }}</strong>
          <p v-if="darf">Guia de pagamento · DARF {{ darf.codigo }}<template v-if="darf.vence"><br>Vencimento em <b>{{ diaMes(darf.vence) }}</b></template></p>
          <p v-if="sub">{{ sub }}</p>
        </div>
        <div v-for="{ g, l, texto } in completos" :key="g.grupo">
          <div class="vim__linha">
            <b>{{ nomeGrupo(l.nome) }}</b>
            <b v-if="l.semCusto || (g.vendido > 0 && g.impostoEstimado == null && g.grupo !== 'rf')">A conferir</b>
            <b v-else-if="l.barra?.tipo === 'isencao' && g.vendido > 0">{{ l.barra.passou ? (g.impostoEstimado ? fmt(g.impostoEstimado) + ' de imposto' : 'Sem imposto') : 'Dentro do limite' }}</b>
            <b v-else>{{ l.direita }}</b>
          </div>
          <p v-if="l.semCusto && g.semCusto?.length">Preço de compra pendente · {{ g.semCusto.join(', ') }}</p>
          <p v-if="texto">{{ texto }}</p>
        </div>
        <div v-if="partesPrej.length" :aria-label="prejuizos">
          <b>Prejuízo estimado para abater</b>
          <p v-for="p in partesPrej" :key="p.rotulo">{{ fmt(p.valor) }} {{ p.rotulo }}</p>
          <p v-if="ressalvaPrej">A estimativa exclui os meses sem preço de compra.</p>
        </div>
        <p v-if="resto">{{ resto }}</p>
      </div>
      <div v-else-if="mesAberto" id="vendas-imposto" class="vim__historico">
        <p v-if="dadosDe">{{ sub }}</p>
        <VendasMensais :meses="meses" :selecionado="mesAberto" detalhe @escolher="selecionado = $event" />
        <div class="vim__extrato" aria-live="polite">
          <p v-if="!mesAberto.operacoes.length">Nenhuma operação registrada em {{ mesEAno(mesAberto.mes) }}.</p>
          <ul v-else :key="mesAberto.mes" :aria-label="'Operações de ' + mesEAno(mesAberto.mes)">
            <li v-for="(o, i) in mesAberto.operacoes" :key="i" class="vim__op">
              <AtivoIcone :ticker="o.ticker" :classe="posicoes?.find(p => p.ticker === o.ticker)?.classe ?? ''" :tamanho="30" />
              <div>
                <div class="vim__linha"><b>{{ o.ticker }}</b><b>{{ fmt(o.valor) }}</b></div>
                <small><time :datetime="o.data">{{ diaMes(o.data) }}</time> · {{ o.lado === 'venda' ? 'Venda' : 'Compra' }}<template v-if="subDaOperacao(o)"> · {{ subDaOperacao(o) }}</template></small>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </AtivosJanela>
  </section>
</template>

<style scoped>
.vim { padding: 0 var(--cvi-g) var(--cvi-v); container: secao / inline-size; font: 400 15px/1.4 var(--nu-font); font-variant-numeric: tabular-nums; color: var(--nu-hn-tinta); }
.vim :is(p,ul) { margin: 0; padding: 0; color: var(--nu-hn-cinza); list-style: none; }
.vim b { color: var(--nu-hn-tinta); font-weight: 550; }
.vim__resumo { padding: var(--espaco); margin-top: 24px; border-radius: 14px; background: var(--nu-hn-painel); }
.vim__grade { display: grid; grid-template-columns: minmax(0,.9fr) minmax(0,1fr); align-items: center; gap: 22px clamp(26px,5cqi,68px); }
.vim__resposta { container-type: inline-size; }
.vim__resposta:last-child { grid-column: 1 / -1; }
.vim strong { display: block; margin: 8px 0; font: 300 clamp(30px,9cqi,46px)/1.05 var(--nu-hn-serifa); letter-spacing: -.04em; text-wrap: balance; }
.vim__principal { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; margin: 8px 0; }
.vim__principal strong { margin: 0; }
.vim__principal time { background: var(--nu-blue-bg); color: var(--nu-blue-text); border-radius: 8px; font: 500 14px/1.4 var(--nu-font); padding: 5px 9px; }
@container (max-width: 330px) {
  .vim__principal { column-gap: 9px; }
  .vim__principal time { font-size: 13px; padding: 4px 7px; }
}
.vim strong.valor { font-size: min(clamp(36px,12cqi,60px), calc(170cqi / var(--digitos))); white-space: nowrap; }
.vim p + p, .vim__linha + p { margin-top: 6px; }
.vim__linha { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 3px 8px; color: var(--nu-hn-cinza); }
.vim__grade:has(.vim__vendas) .vim__limite { grid-column: 1; }
.vim__vendas.dupla { grid-column: 2; grid-row: 1 / span 2; }
.vim__regua { height: 14px; background: var(--nu-hn-fio); mask: repeating-linear-gradient(90deg,#000 0 5px,transparent 5px 8px); border-radius: 2px; margin: 8px 0; }
.vim__regua span { display: block; height: 100%; background: var(--nu-blue); transform-origin: left; }
.vim__limite p { font-size: 14px; }
.vim footer { display: flex; align-items: center; gap: 8px 16px; margin: 14px 0 -10px; }
.vim__abrir { display: flex; flex: none; align-items: center; gap: 8px; min-height: 44px; margin-left: auto; padding: 0; border: 0; background: transparent; color: var(--nu-blue-text); cursor: pointer; font: 500 15px/1.4 var(--nu-font); }
.vim__abrir:hover { text-decoration: underline; text-underline-offset: 4px; }
.vim .vim__abas.doc-opcoes { flex: none; width: 100%; flex-wrap: nowrap; }
.vim .vim__abas.doc-opcoes button { flex: 1; padding-inline: 4px; }
.vim__calculo, .vim__historico { display: grid; grid-template-columns: minmax(0,1fr); gap: 22px; margin-top: 18px; overflow-wrap: anywhere; }
.vim__total { padding: 20px; border-radius: 14px; background: var(--nu-hn-painel); }
.vim__total strong { font-size: clamp(32px,8cqi,44px); }
/* O seletor permanece no mesmo lugar entre meses com quantidades diferentes de operações. */
.vim__operacoes :deep(.vaj__miolo) { height: min(656px,88dvh); }
.vim__extrato ul { display: grid; gap: 18px; }
.vim__op { display: grid; grid-template-columns: 30px minmax(0,1fr); align-items: center; gap: 12px; }
.vim__op small { display: block; font-size: 14px; margin-top: 3px; }
@container secao (max-width: 720px) {
  .vim__resumo, .vim__abrir { font-size: 14px; }
  .vim__grade { grid-template-columns: minmax(0,1fr); gap: 20px; }
  .vim__vendas.dupla { grid-area: auto; }
  .vim footer { margin-block: 12px -4px; gap: 8px; }
  .vim__limite p { font-size: 13px; }
}
@container secao (max-width: 330px) {
  .vim__abrir svg { display: none; }
}
@container leitura (max-width: 400px) {
  .vim__calculo, .vim__historico { font-size: 14px; gap: 18px; }
  .vim__total { padding: 16px; }
  .vim__op small { font-size: 13px; }
}
@media (prefers-reduced-motion:no-preference) {
  .vim__regua span { animation: alcance .55s var(--nu-ease-saida); }
  .vim__extrato ul { animation: entrar .25s var(--nu-ease-saida); }
}
@keyframes alcance { from { transform: scaleX(0); } }
@keyframes entrar { from { opacity: .3; transform: translateY(4px); } }
</style>
