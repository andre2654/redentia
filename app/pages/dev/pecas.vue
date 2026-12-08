<script setup lang="ts">
// SÓ NO DEV (11/11/2026, robustez): as peças da base que toda tela usa, em
// cada tom e tamanho, sobre o creme, o branco e o carvão, com os estados que
// dá para ver parado (escolhida, desabilitada, ocupado, aberto). O hover não
// fica numa foto; o foco, sim: o foto-tempo.mjs foca com --foco="seletor".
// Fora do `nuxi dev` a rota nem existe: o nuxt.config tira pages/dev/ da
// lista (pages:extend). O middleware de 404 fica como segunda trava.
import type { OpcaoDoTrilho } from '~/components/nu/NuTrilho.vue'

definePageMeta({
  layout: false,
  middleware: [() => {
    if (!import.meta.dev) return abortNavigation(createError({ statusCode: 404, statusMessage: 'Página não encontrada' }))
  }],
})
useSeoMeta({ title: 'Peças da base (dev)', robots: 'noindex, nofollow' })

/* ————— NuTrilho ————— */
type Periodo = '1mo' | '6mo' | '12mo' | '5y'
const PERIODOS: OpcaoDoTrilho<Periodo>[] = [
  { valor: '1mo', rotulo: '1M', extenso: '1 mês' },
  { valor: '6mo', rotulo: '6M', extenso: '6 meses' },
  { valor: '12mo', rotulo: '12M', extenso: '12 meses' },
  { valor: '5y', rotulo: '5A', extenso: '5 anos' },
]
const TIPOS: OpcaoDoTrilho<string>[] = [
  { valor: 'todos', rotulo: 'Todos', contagem: 48 },
  { valor: 'acoes', rotulo: 'Ações', contagem: 31 },
  { valor: 'fiis', rotulo: 'FIIs', contagem: 12 },
  { valor: 'bdrs', rotulo: 'BDRs', contagem: 5 },
  { valor: 'rf', rotulo: 'Renda fixa', contagem: 0, desabilitada: true },
]
const LENTES: OpcaoDoTrilho<string>[] = [
  { valor: 'ativos', rotulo: 'Ativos', controla: 'pecas-lente' },
  { valor: 'mundo', rotulo: 'No mundo', controla: 'pecas-lente' },
  { valor: 'cadeia', rotulo: 'Na cadeia', controla: 'pecas-lente' },
  { valor: 'riscos', rotulo: 'Riscos', controla: 'pecas-lente' },
]
const MUITOS: OpcaoDoTrilho<string>[] = ['Tudo', 'Sua carteira', 'Ações', 'Macro', 'FIIs', 'Tesouro', 'Cripto', 'Exterior'].map((r) => ({ valor: r, rotulo: r }))
const periodo = ref<Periodo>('12mo')
const periodoP = ref<Periodo>('6mo')
const periodoEsc = ref<Periodo>('12mo')
const periodoEscP = ref<Periodo>('1mo')
const tipo = ref('todos')
const tipoBranco = ref('acoes')
const lente = ref('ativos')
const lenteLarga = ref('mundo')
const muitos = ref('Macro')
const ocupado = ref(false)
function trocarOcupado() {
  ocupado.value = true
  setTimeout(() => { ocupado.value = false }, 1600)
}

/* ————— NuAcordeao ————— */
const aberto1 = ref(true)
const aberto2 = ref(false)
const FAQ = [
  { q: 'A Aportou diz o que comprar?', a: 'Não. A Aportou explica em português claro o que os números dizem; a decisão é sua.' },
  { q: 'De onde vêm os dados?', a: 'Da B3, da CVM e das empresas, com a data de cada número ao lado dele.' },
]

const TONS = ['neutro', 'azul', 'verde', 'vermelho', 'ambar', 'carvao', 'contorno'] as const

/* ————— segunda passada (08/12/2026) ————— */
const LINHAS_PROVENTOS = [
  ['21/11/2026', 'Dividendo', '20/12/2026', 'R$ 0,4523'],
  ['21/11/2026', 'JCP', '20/12/2026', 'R$ 0,3012'],
  ['04/08/2026', 'Dividendo', '20/09/2026', 'R$ 0,6740'],
  ['04/08/2026', 'JCP', '20/09/2026', 'R$ 0,2201'],
  ['02/06/2026', 'Dividendo', '20/07/2026', 'R$ 0,9012'],
  ['13/03/2026', 'Dividendo', '20/04/2026', 'R$ 1,1050'],
]
const RANKING = [
  { pos: 1, t: 'BTGP3', nome: 'BTG Pactual', dy: '14,2%', var: 1.39, sub: 'pago em 20/11' },
  { pos: 2, t: 'PETR4', nome: 'Petrobras', dy: '12,8%', var: -0.42, sub: 'pago em 20/12' },
  { pos: 3, t: 'BBAS3', nome: 'Banco do Brasil', dy: '11,1%', var: 0, sub: 'pago em 12/12' },
  { pos: 10, t: 'TAEE11', nome: 'Taesa', dy: '9,7%', var: 0.88, sub: 'pago em 28/11' },
]
const tabelaAberta = ref(false)
const carregandoTabela = ref(true)
const varTexto = (v: number) => (v > 0 ? `+${v.toFixed(2).replace('.', ',')}%` : v < 0 ? `−${Math.abs(v).toFixed(2).replace('.', ',')}%` : '0,00%')
const varClasse = (v: number) => (v > 0 ? 'nu-tabela__var--alta' : v < 0 ? 'nu-tabela__var--queda' : 'nu-tabela__var--zero')
const CARTOES_LINK = [
  { titulo: 'Juros compostos', texto: 'Quanto um aporte mensal vira no tempo.', to: '/calculadora/juros-compostos' },
  { titulo: 'Aposentadoria', texto: 'Quanto juntar para viver de renda.', to: '/calculadora/aposentadoria' },
  { titulo: 'Dividend yield', texto: 'O rendimento de um papel em proventos.', to: '/calculadora/dividend-yield' },
  { titulo: 'Preço teto', texto: 'Bazin, Graham e os outros métodos.', to: '/calculadora/preco-teto' },
]
const VEJA_LINKS = [
  { href: '/dividendos/PETR4', label: 'Dividendos de PETR4' },
  { href: '/calculadora/preco-teto', label: 'Preço teto de PETR4' },
  { href: '/quanto-rende/PETR4', label: 'Quanto rende PETR4' },
  { href: '/setor/energia', label: 'Setor de energia' },
  { href: '/rankings', label: 'Rankings' },
]
const modo = ref<string>('mes')
const MODOS: OpcaoDoTrilho<string>[] = [{ valor: 'mes', rotulo: 'Por mês' }, { valor: 'ano', rotulo: 'Por ano' }, { valor: 'total', rotulo: 'Total' }]
const VALORES: OpcaoDoTrilho<string>[] = ['R$ 1.000', 'R$ 5.000', 'R$ 10.000', 'R$ 50.000', 'R$ 100.000,00', 'R$ 500.000,00'].map((r) => ({ valor: r, rotulo: r }))
const valorPronto = ref('R$ 10.000')
const filtro = ref<string | number>('todos')
const FILTROS = [{ valor: 'todos', rotulo: 'Todos' }, { valor: 'acoes', rotulo: 'Ações', contagem: 31 }, { valor: 'fiis', rotulo: 'FIIs', contagem: 12 }, { valor: 'bdrs', rotulo: 'BDRs', contagem: 5 }, { valor: 'etf', rotulo: 'ETFs', contagem: 0, desabilitada: true }]
const POPULARES = ['PETR4', 'VALE3', 'ITUB4', 'BBAS3', 'TAEE11'].map((t) => ({ valor: t, rotulo: t }))
const sanfonaCartao = ref(false)
const FAQ_LONGO = [
  ...FAQ,
  { q: 'O que é o preço teto?', a: 'É o preço máximo que um método aceita pagar por uma ação. Veja o guia do preço teto.', link: { texto: 'o guia do preço teto', to: '/guias/como-calcular-preco-teto' } },
  { q: 'A conta é atualizada todo dia?', a: 'Sim, depois de cada pregão, com os preços de fechamento da B3.' },
  { q: 'Posso compartilhar o resultado?', a: 'Sim: o link da calculadora guarda os valores que você escreveu.' },
]
const ligado = ref(true)
const desligado = ref(false)
const slider = ref(35)
const marcado = ref(true)
const folha = ref(false)
const PASSOS = [
  { titulo: 'Conecte o banco', texto: 'Pelo Open Finance, só leitura. A Aportou não movimenta nada.' },
  { titulo: 'A Aportou lê a carteira', texto: 'Junta as contas, separa por classe e mostra o que mudou desde ontem.' },
  { titulo: 'Pergunte o que quiser', texto: 'No canto da tela ou no WhatsApp, com a sua carteira na conversa.' },
]
const CARTOES = ['Petrobras', 'Itaú', 'Vale', 'WEG', 'Ambev', 'Copel', 'Itaúsa', 'Taesa', 'BB']
</script>

<template>
  <main class="pec">
    <header class="pec__topo">
      <p class="nu-secao__rotulo">Dev · segunda passada (08/12/2026)</p>
      <h1 class="pec__h1">Peças da base.</h1>
      <p class="pec__dek">Uma língua só: cada peça com os seus estados. O guia de uso está em docs/aportou/identidade-nova.md, seção 11.</p>
      <nav class="pec__indice" aria-label="Peças">
        <a v-for="i in ['selo', 'tabela', 'pe', 'cartao', 'veja', 'seletor', 'sanfona', 'fecho', 'campos', 'leitura', 'outros', 'rodape', 'trilho', 'link', 'acordeao']" :key="i" :href="`#${i}`" class="nu-pilula nu-pilula--contorno">{{ i }}</a>
      </nav>
    </header>

    <!-- ————— NuSelo (a pílula) ————— -->
    <section id="selo" class="pec__sec">
      <h2 class="pec__h2">NuSelo</h2>
      <p class="pec__nota">Um selo só: a pílula da .nu-pilula (26px, 13px 600; p 22px, 12px), sem letra espaçada, com os tons semânticos.</p>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--creme">
          <p class="pec__rot">m (26px) · sobre creme</p>
          <div class="pec__selos"><NuSelo v-for="t in TONS" :key="t" :tom="t">{{ t }}</NuSelo></div>
          <p class="pec__rot">p (22px)</p>
          <div class="pec__selos"><NuSelo v-for="t in TONS" :key="t" :tom="t" tamanho="p">{{ t }}</NuSelo></div>
          <p class="pec__rot">com ponto</p>
          <div class="pec__selos">
            <NuSelo tom="verde" ponto>Bolsa aberta</NuSelo>
            <NuSelo tom="ambar" ponto>Pede atenção</NuSelo>
            <NuSelo tom="neutro" ponto>Bolsa fechada</NuSelo>
            <NuSelo tom="vermelho" ponto tamanho="p">Em risco</NuSelo>
          </div>
        </div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">sobre branco · .nu-pilula (a classe do mesmo desenho)</p>
          <div class="pec__selos"><NuSelo tom="azul">Convicção 97</NuSelo><NuSelo tom="verde">30,8% abaixo</NuSelo><span class="nu-pilula">Ilustração</span><span class="nu-pilula nu-pilula--azul">Bazin</span><span class="nu-pilula nu-pilula--claro">12 ativos</span></div>
          <p class="pec__rot">corrido (no meio da frase)</p>
          <p class="pec__texto">A tese segue de pé (<NuSelo tom="verde" tamanho="p" corrido>a favor</NuSelo>, margem <NuSelo tom="ambar" tamanho="p" corrido>pendente</NuSelo>) com o guidance revisto para cima.</p>
        </div>
        <div class="pec__sup pec__sup--carvao">
          <p class="pec__rot">sobre carvão (sobre="escuro")</p>
          <div class="pec__selos"><NuSelo v-for="t in TONS" :key="t" :tom="t" sobre="escuro">{{ t }}</NuSelo></div>
        </div>
      </div>
    </section>

    <!-- ————— NuTabelaCartao ————— -->
    <section id="tabela" class="pec__sec">
      <h2 class="pec__h2">NuTabelaCartao e .nu-tabela</h2>
      <p class="pec__nota">Um cartão de tabela: cabeça (título e apoio), cabeçalho 44 no creme quase branco, linhas 56 (48 na densa), número à direita, soma no pé, "Ver os N", esqueleto com as mesmas medidas. No celular a 1ª coluna fica presa e o resto rola com a sombra de borda.</p>
      <div class="pec__pilha">
        <NuTabelaCartao
          titulo="Os últimos 12 meses" apoio="Proventos pagos por ação de PETR4, pela data com."
          :colunas="['Data com', 'Tipo', 'Pagamento', 'Valor por ação']" :linhas="LINHAS_PROVENTOS"
          :rodape="['Total', '', '', 'R$ 3,6538']" :visiveis="4" v-model:aberta="tabelaAberta" :forte="3"
          nota="Fonte: avisos de proventos da B3."
        />
        <NuTabelaCartao :visiveis="3" :total="RANKING.length" rotulo-mais="Ver as 4 ações">
          <template #topo><span class="pec__topo-tab">Quem mais pagou em 12 meses</span><NuFiltro v-model="filtro" :opcoes="FILTROS.slice(0, 3)" rotulo="Tipo" :rola="false" /></template>
          <template #default="{ escondida }">
            <table class="nu-tabela nu-tabela--presa">
              <thead><tr><th scope="col" class="nu-tabela__pos">#</th><th scope="col">Ativo</th><th scope="col" class="nu-tabela__num">Dividend yield</th><th scope="col" class="nu-tabela__num">Dia</th><th scope="col">Fatia</th></tr></thead>
              <tbody>
                <tr v-for="(l, i) in RANKING" v-show="!escondida(i)" :key="l.t" class="nu-tabela__clicavel" :class="{ 'nu-tabela__marcada': i === 1 }">
                  <td class="nu-tabela__pos">{{ l.pos }}</td>
                  <th scope="row"><NuxtLink :to="`/asset/${l.t}`" class="nu-tabela__ativo nu-tabela__esticado"><span class="nu-icone">{{ l.t.slice(0, 1) }}</span><span class="nu-tabela__ativo-texto"><span class="nu-tabela__ativo-nome">{{ l.nome }}</span><span class="nu-tabela__ativo-codigo">{{ l.t }}</span></span></NuxtLink></th>
                  <td class="nu-tabela__num nu-tabela__principal">{{ l.dy }}<span class="nu-tabela__sub">{{ l.sub }}</span></td>
                  <td class="nu-tabela__num" :class="varClasse(l.var)">{{ varTexto(l.var) }}</td>
                  <td><span class="nu-tabela__barra"><i :style="{ width: `${100 - i * 20}%` }" /></span></td>
                </tr>
              </tbody>
            </table>
          </template>
          <template #pe>Ações e FIIs. Atualizado depois de cada pregão.</template>
        </NuTabelaCartao>
        <div class="pec__grade">
          <NuTabelaCartao titulo="Densa (48), a agenda" densa :colunas="['Data', 'Papel', 'Valor']" :linhas="[['Seg, 08/12', 'TAEE11', 'R$ 0,85'], ['Ter, 09/12', 'BBAS3', 'R$ 0,42'], ['Qua, 10/12', 'ITSA4', 'R$ 0,02']]" />
          <div class="pec__pilha">
            <p class="pec__rot">carregando (o esqueleto) · <button type="button" class="nu-link-sublinhado" @click="carregandoTabela = !carregandoTabela">alternar</button></p>
            <NuTabelaCartao titulo="Carregando" :carregando="carregandoTabela" :linhas-esqueleto="3" :colunas="['Data', 'Papel', 'Valor']" :linhas="[['Seg, 08/12', 'TAEE11', 'R$ 0,85'], ['Ter, 09/12', 'BBAS3', 'R$ 0,42'], ['Qua, 10/12', 'ITSA4', 'R$ 0,02']]" />
          </div>
        </div>
        <div class="pec__grade">
          <div class="nu-cartao-b pec__cartao-p">
            <p class="pec__rot">.nu-tabela--chave-valor e .nu-tabela__tom (calor)</p>
            <table class="nu-tabela nu-tabela--chave-valor nu-tabela--rente"><tbody>
              <tr><th scope="row">Variação no dia</th><td class="nu-tabela__var--alta">+0,96%</td></tr>
              <tr><th scope="row">Dividend yield 12m</th><td>12,8%</td></tr>
              <tr class="nu-tabela__total"><th scope="row">Total</th><td>R$ 4,12</td></tr>
            </tbody></table>
            <table class="nu-tabela nu-tabela--rente pec__calor"><tbody><tr>
              <td class="nu-tabela__num nu-tabela__tom--alta-3">+4,1%</td><td class="nu-tabela__num nu-tabela__tom--alta-1">+0,8%</td><td class="nu-tabela__num nu-tabela__tom--zero">0,0%</td><td class="nu-tabela__num nu-tabela__tom--queda-1">−0,6%</td><td class="nu-tabela__num nu-tabela__tom--queda-3">−3,9%</td>
            </tr></tbody></table>
          </div>
          <div class="nu-cartao-b pec__cartao-p">
            <p class="pec__rot">.nu-pares (a ficha) e .nu-grade (linhas que são botão)</p>
            <dl class="nu-pares nu-pares--compacta">
              <div><dt>Cotação</dt><dd>R$ 37,42</dd></div>
              <div><dt>Variação no dia</dt><dd class="nu-tabela__var--queda">−0,42%</dd></div>
              <div class="nu-pares__total"><dt>Valor de mercado</dt><dd>R$ 487 bi</dd></div>
            </dl>
            <div class="nu-grade pec__grade-k1" style="--nu-grade-colunas: minmax(0, 1fr) 88px 96px" role="table" aria-label="Exemplo de grade">
              <div class="nu-grade__cabeca" role="row"><span role="columnheader">Ativo</span><span role="columnheader" class="nu-grade__num">Peso</span><span role="columnheader" class="nu-grade__num">Valor</span></div>
              <div class="nu-grade__grupo" role="row"><span role="cell">Ações</span><span role="cell" class="nu-grade__num">62%</span><span role="cell" class="nu-grade__num">R$ 211 mil</span></div>
              <button type="button" class="nu-grade__linha" role="row"><span role="cell">PETR4</span><span role="cell" class="nu-grade__num">8,1%</span><span role="cell" class="nu-grade__num">R$ 27,6 mil</span></button>
              <button type="button" class="nu-grade__linha nu-grade__linha--marcada" role="row"><span role="cell">VALE3</span><span role="cell" class="nu-grade__num">6,4%</span><span role="cell" class="nu-grade__num">R$ 21,8 mil</span></button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ————— NuPeMeta ————— -->
    <section id="pe" class="pec__sec">
      <h2 class="pec__h2">NuPeMeta (e o CalcMetaStrip)</h2>
      <p class="pec__nota">O pé de conteúdo: um fio, a fonte à esquerda, "Atualizado em dd/mm/aaaa" à direita; empilha no celular. Os chips saíram.</p>
      <div class="pec__pilha">
        <CalcMetaStrip label="Calculadora · Aposentadoria" :chips="['100% gratuito', 'Cálculo instantâneo']" updated="30 de abril de 2026" class="pec__sem-regua">
          Cálculos baseados na regra dos 4% (estudo de Trinity). Fontes: <a href="https://www.bcb.gov.br">Banco Central</a>, INSS.
        </CalcMetaStrip>
        <NuPeMeta atualizado="2026-12-07" :fontes="['Cotação: B3, pregão de 07/12/2026.', 'Proventos: avisos de proventos da B3.']" aviso />
        <NuPeMeta atualizado="2026-04-30" voltar="/calculadora/quanto-investir" voltar-rotulo="Calculadora de aporte mensal">Cenário com aporte de R$ 500 por mês e 10% ao ano.</NuPeMeta>
        <NuPeMeta quieto :links="[{ rotulo: 'Termos', to: '/institucional/terms' }, { rotulo: 'Privacidade', to: '/institucional/privacy' }]">A Aportou não é corretora e não recomenda compra ou venda.</NuPeMeta>
      </div>
    </section>

    <!-- ————— NuCartaoLink + .nu-grade-cartoes ————— -->
    <section id="cartao" class="pec__sec">
      <h2 class="pec__h2">NuCartaoLink e .nu-grade-cartoes</h2>
      <p class="pec__nota">O cartão inteiro é o link: sobe 2px com --nu-cartao-sombra-hover, a seta anda 3px, foco no anel. A grade segue o número de itens (2 em 2, 4 em 2x2): nada de órfão.</p>
      <div class="pec__pilha">
        <p class="pec__rot">dois itens · m</p>
        <ul class="nu-grade-cartoes"><li v-for="c in CARTOES_LINK.slice(0, 2)" :key="c.to"><NuCartaoLink v-bind="c" /></li></ul>
        <p class="pec__rot">três itens · com acao="Abrir" e tag="h3"</p>
        <ul class="nu-grade-cartoes"><li v-for="c in CARTOES_LINK.slice(0, 3)" :key="c.to"><NuCartaoLink v-bind="c" acao="Abrir" tag="h3" /></li></ul>
        <p class="pec__rot">quatro itens (2x2) · p</p>
        <ul class="nu-grade-cartoes"><li v-for="c in CARTOES_LINK" :key="c.to"><NuCartaoLink v-bind="c" tamanho="p" /></li></ul>
        <p class="pec__rot">.nu-cartao-b--link à mão (com .nu-cartao-b__seta)</p>
        <NuxtLink to="/teses" class="nu-cartao-b nu-cartao-b--link pec__cartao-link"><span>As teses da Aportou</span><svg class="nu-cartao-b__seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg></NuxtLink>
      </div>
    </section>

    <!-- ————— NuVejaTambem ————— -->
    <section id="veja" class="pec__sec">
      <h2 class="pec__h2">NuVejaTambem (grade, linha, lista)</h2>
      <NuVejaTambem forma="grade" titulo="Outras calculadoras" nivel="h3" :itens="CARTOES_LINK.slice(0, 3)" :regua="false" />
      <NuVejaTambem forma="linha" :itens="CARTOES_LINK" :regua="false" class="pec__veja" />
      <div class="pec__grade pec__veja">
        <NuVejaTambem forma="lista" :links="VEJA_LINKS" :visiveis="3" :regua="false" />
        <NuVejaTambem :links="VEJA_LINKS" :regua="false" />
      </div>
    </section>

    <!-- ————— NuSegmentado / NuTrilho + NuFiltro ————— -->
    <section id="seletor" class="pec__sec">
      <h2 class="pec__h2">NuSegmentado (NuTrilho) e NuFiltro</h2>
      <p class="pec__nota">O segmentado do C5: a escolhida branca sobre o trilho creme, que desliza; rola de lado em vez de cortar. O filtro é a .nu-pilula--contorno (32px), a escolhida carvão.</p>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--creme">
          <p class="pec__rot">NuSegmentado m · p</p>
          <NuSegmentado v-model="modo" :opcoes="MODOS" rotulo="Ver por" />
          <NuSegmentado v-model="modo" :opcoes="MODOS" rotulo="Ver por (p)" tamanho="p" />
          <p class="pec__rot">não cabe: rola (valores prontos de calculadora)</p>
          <div class="pec__estreito-s"><NuSegmentado v-model="valorPronto" :opcoes="VALORES" rotulo="Valor" largo /></div>
        </div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">NuFiltro (botão, com contagem e desabilitada)</p>
          <NuFiltro v-model="filtro" :opcoes="FILTROS" rotulo="Tipo de ativo" />
          <p class="pec__rot">atalhos (nenhum aceso) · e o link (aria-current)</p>
          <NuFiltro :opcoes="POPULARES" rotulo="Papéis populares" />
          <NuFiltro como="link" model-value="dy" :opcoes="[{ valor: 'dy', rotulo: 'Dividend yield', to: '/ranking/maiores-dividend-yield' }, { valor: 'score', rotulo: 'Score', to: '/ranking/redentia-score' }]" rotulo="Rankings" />
        </div>
      </div>
    </section>

    <!-- ————— sanfona ————— -->
    <section id="sanfona" class="pec__sec">
      <h2 class="pec__h2">NuAcordeao, NuFaqAccordion, NuSecaoFaq</h2>
      <p class="pec__nota">Um "+" no círculo creme (NuMais). Sem botão "Perguntar à IA": a conversa mora no canto.</p>
      <div class="pec__grade">
        <NuAcordeao v-model:aberto="sanfonaCartao" cartao nivel="h3" sub="Como a Aportou monta o ranking, de onde vem cada número.">
          <template #titulo>Mais sobre este ranking</template>
          <p class="pec__p">O ranking usa os proventos dos últimos 12 meses e o preço de fechamento do pregão.</p>
        </NuAcordeao>
        <NuFaqAccordion :items="FAQ_LONGO" :schema="false" :visiveis="3" />
      </div>
      <NuSecaoFaq titulo="Perguntas frequentes" dek="O que mais perguntam sobre as calculadoras." :itens="FAQ_LONGO" :visiveis="4" :schema="false" lado />
    </section>

    <!-- ————— fechos ————— -->
    <section id="fecho" class="pec__sec">
      <h2 class="pec__h2">MercadoFecho, NuCtaBanner, CtaConectarCarteira</h2>
      <MercadoFecho rotulo="Tesouro Direto" :primary="{ label: 'Ver o Tesouro', to: '/tesouro' }" :link="{ label: 'Ver todos os títulos', to: '/tesouro' }" aviso="Simulação educativa. Não é recomendação de compra ou venda." class="pec__fecho">
        <template #title>Acompanhe os seus títulos</template>
        <template #subtitle>A Aportou junta o Tesouro com o resto da carteira.</template>
      </MercadoFecho>
      <MercadoFecho variante="carvao" :primary="{ label: 'Ver as teses', to: '/teses' }" class="pec__fecho">
        <template #title>Variante carvão (a tela já tem o seu azul)</template>
      </MercadoFecho>
      <div class="pec__pilha">
        <NuCtaBanner title="Simule os seus proventos" subtitle="Quanto a sua carteira paga por mês, com os dados da B3." to="/calculadora/acoes" />
        <NuCtaBanner variante="quieta" title="Variante quieta" subtitle="Sem a pílula azul: convive com o azul da tela." to="/calculadora/acoes" />
        <CtaConectarCarteira titulo="Veja os proventos da sua carteira" corpo="Conecte os seus bancos e a Aportou mostra quanto você recebe." to="/assinar?quiz=1&de=dividendos" />
      </div>
    </section>

    <!-- ————— campos ————— -->
    <section id="campos" class="pec__sec">
      <h2 class="pec__h2">Campos</h2>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--branco pec__campos">
          <label class="pec__campo"><span>.nu-campo (48)</span><input class="nu-campo" placeholder="Seu e-mail"></label>
          <label class="pec__campo"><span>.nu-campo--p (40)</span><input class="nu-campo nu-campo--p" placeholder="Filtrar"></label>
          <label class="pec__campo"><span>prefixo de moeda</span><span class="nu-campo-moeda"><span class="nu-campo-moeda__prefixo">R$</span><input class="nu-campo" inputmode="decimal" value="1.000,00"></span></label>
          <label class="pec__campo"><span>.nu-campo--select</span><select class="nu-campo nu-campo--select"><option>Todos os setores</option><option>Energia</option><option>Bancos</option></select></label>
          <label class="pec__campo"><span>[readonly]</span><input class="nu-campo" readonly value="voce@exemplo.com"></label>
          <label class="pec__campo"><span>aria-invalid</span><input class="nu-campo" aria-invalid="true" value="email@"></label>
        </div>
        <div class="pec__sup pec__sup--branco pec__campos">
          <label class="pec__campo"><span>.nu-campo--area</span><textarea class="nu-campo nu-campo--area" placeholder="Escreva a sua mensagem" /></label>
          <label class="pec__linha"><input v-model="marcado" type="checkbox" class="nu-check"> <span>.nu-check (marcada)</span></label>
          <label class="pec__linha"><input type="checkbox" class="nu-check"> <span>.nu-check</span></label>
          <div class="pec__linha"><NuToggle v-model="ligado" aria-label="Ligado" /><NuToggle v-model="desligado" aria-label="Desligado" /><span>NuToggle (o interruptor único)</span></div>
          <label class="pec__campo"><span>.nu-slider ({{ slider }}%)</span><input v-model.number="slider" type="range" min="0" max="100" class="nu-slider" :style="{ '--nu-slider-p': `${slider}%` }"></label>
        </div>
      </div>
    </section>

    <!-- ————— leitura ————— -->
    <section id="leitura" class="pec__sec">
      <h2 class="pec__h2">Leitura: NuMigalha, NuArtigoTopo, .nu-prosa, NuPassos, NuCodigo, .nu-kbd</h2>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--creme"><p class="pec__rot">NuMigalha sobre o creme</p><NuMigalha :itens="[{ rotulo: 'Guias', to: '/guias' }, { rotulo: 'Renda fixa', to: '/guias' }, { rotulo: 'CDB, LCI e LCA' }]" /></div>
        <div class="pec__sup pec__azul"><p class="pec__rot">NuMigalha sobre o azul</p><NuMigalha sobre="azul" :itens="[{ rotulo: 'Rankings', to: '/rankings' }, { rotulo: 'Dividend yield' }]" /></div>
      </div>
      <div class="pec__artigo">
        <NuArtigoTopo :regua="false" :migalha="[{ rotulo: 'Guias', to: '/guias' }, { rotulo: 'Renda fixa' }]" titulo="CDB, LCI e LCA: qual rende mais" dek="A conta líquida de imposto, com o CDI de hoje e os prazos que mudam tudo." meta="Atualizado em 04/08/2026 · 13 min de leitura" />
        <div class="nu-prosa pec__prosa">
          <p>O CDB paga imposto de renda; a LCI e a LCA, não. Por isso <strong>a taxa bruta engana</strong>: um CDB de 110% do CDI pode render menos que uma LCI de 92%. Veja <a href="/glossario">o glossário</a> para cada termo.</p>
          <h2>A conta líquida</h2>
          <p>Divida a taxa da LCI por (1 − alíquota). Com a alíquota de 15%, use <code>taxa / 0,85</code>.</p>
          <ol><li>Ache a alíquota pelo prazo.</li><li>Converta a taxa isenta.</li><li>Compare as duas.</li></ol>
        </div>
      </div>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--branco"><p class="pec__rot">NuPassos (vertical, ativo = 1)</p><NuPassos :passos="PASSOS" :ativo="1" /></div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">NuCodigo (rola, não quebra) · .nu-kbd</p>
          <NuCodigo rotulo="Endpoint" :linhas="['https://api.aportou.app/mcp']" copiar />
          <p class="pec__texto">Busque com <kbd class="nu-kbd">⌘</kbd> <kbd class="nu-kbd">K</kbd>, feche com <kbd class="nu-kbd">Esc</kbd>. No texto: <code class="nu-codigo">Authorization: Bearer</code>.</p>
        </div>
      </div>
      <div class="pec__sup pec__sup--branco pec__veja"><p class="pec__rot">NuPassos horizontal</p><NuPassos :passos="PASSOS" direcao="horizontal" tag="h3" /></div>
    </section>

    <!-- ————— outros ————— -->
    <section id="outros" class="pec__sec">
      <h2 class="pec__h2">NuBarra, NuLegenda, NuTicker, NuFolha, NuBotaoSeta #icone, .nu-icone, NuFollowButton</h2>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">NuBarra (valor · tons · fatias)</p>
          <NuBarra :valor="0.045" :maximo="0.2" largura="220px" />
          <NuBarra :valor="0.7" tom="azul" largura="220px" />
          <NuBarra :valor="0.3" tom="ambar" largura="220px" />
          <NuBarra :fatias="[{ valor: 62, cor: 'var(--nu-blue)', rotulo: 'Ações' }, { valor: 24, cor: 'var(--nu-sage)', rotulo: 'Renda fixa' }, { valor: 14, cor: 'var(--nu-azul-aviso)', rotulo: 'FIIs' }]" largura="260px" :altura="8" />
          <p class="pec__rot">NuLegenda</p>
          <NuLegenda :itens="[{ rotulo: 'Sua carteira', cor: 'var(--nu-blue)', valor: '+12,4%' }, { rotulo: 'Ibovespa', cor: 'var(--nu-ink)', traco: 'cheio' }, { rotulo: 'CDI', cor: 'var(--nu-gray)', traco: 'tracejado' }]" />
        </div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">NuTicker</p>
          <div class="pec__selos"><NuTicker codigo="PETR4" /><NuTicker codigo="VALE3" to="/asset/VALE3" /><NuTicker codigo="ITUB4" tom="alta" /><NuTicker codigo="MGLU3" tom="queda" /><NuTicker codigo="+5" tom="neutro" /><NuTicker codigo="BBAS3" tamanho="p" /></div>
          <p class="pec__rot">.nu-icone</p>
          <div class="pec__selos"><span class="nu-icone"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 20V12M12 20V5M18 20v-6" /></svg></span><span class="nu-icone nu-icone--azul"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="m3 17 6-6 4 4 8-8" /></svg></span><span class="nu-icone nu-icone--verde"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M20 6L9 17l-5-5" /></svg></span></div>
          <p class="pec__rot">NuBotaoSeta com #icone · NuFollowButton (o sino)</p>
          <div class="pec__selos">
            <NuBotaoSeta tamanho="p" variante="contorno" sem-seta><template #icone><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14" /></svg></template>Compartilhar</NuBotaoSeta>
            <NuFollowButton :following="false" tamanho="p" />
            <NuFollowButton :following="true" tamanho="p" />
          </div>
          <p class="pec__rot">NuFolha</p>
          <NuBotaoSeta tamanho="p" variante="carvao" @click="folha = true">Abrir a folha</NuBotaoSeta>
          <NuFolha v-model:aberta="folha" titulo="Raio-X do BOVA11" apoio="As 10 maiores posições do fundo.">
            <dl class="nu-pares"><div><dt>Vale</dt><dd>11,2%</dd></div><div><dt>Petrobras</dt><dd>9,8%</dd></div><div><dt>Itaú</dt><dd>8,1%</dd></div></dl>
            <template #pe><NuBotaoSeta tamanho="m" variante="contorno" sem-seta @click="folha = false">Fechar</NuBotaoSeta></template>
          </NuFolha>
        </div>
      </div>
    </section>

    <!-- ————— rodapé enxuto ————— -->
    <section id="rodape" class="pec__sec">
      <h2 class="pec__h2">NuFooter variante="enxuto"</h2>
      <p class="pec__nota">Só a linha legal, nas telas logadas (definePageMeta({ rodape: 'enxuto' })). O completo está no pé de qualquer página pública.</p>
      <NuFooter variante="enxuto" class="pec__enxuto" />
    </section>


    <!-- ————— NuTrilho ————— -->
    <section id="trilho" class="pec__sec">
      <h2 class="pec__h2">NuTrilho (todos os estados)</h2>
      <p class="pec__nota">Clique ou use as setas: a pílula desliza (520ms, <code>--nu-ease-troca</code>) e a letra troca de cor onde ela passa.</p>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--creme">
          <p class="pec__rot">creme · claro m (com contagem e desabilitada)</p>
          <NuTrilho id="pec-tipo" v-model="tipo" :opcoes="TIPOS" rotulo="Tipo de ativo" />
          <p class="pec__rot">claro p</p>
          <NuTrilho id="pec-periodo-p" v-model="periodoP" :opcoes="PERIODOS" tamanho="p" rotulo="Período (p)" />
          <p class="pec__rot">claro m · abas (papel tablist, idBase)</p>
          <NuTrilho id="pec-lente" v-model="lente" :opcoes="LENTES" papel="tablist" id-base="pecas-aba" rotulo="Lentes" />
          <p id="pecas-lente" class="pec__legenda" role="tabpanel" :aria-labelledby="`pecas-aba-${lente}`">Painel da lente: {{ lente }}</p>
        </div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">branco · claro m</p>
          <NuTrilho id="pec-periodo" v-model="periodo" :opcoes="PERIODOS" rotulo="Período (m)" />
          <p class="pec__rot">claro m · ocupado (o dado chegando)</p>
          <div class="pec__linha">
            <NuTrilho v-model="tipoBranco" :opcoes="TIPOS.slice(0, 4)" :ocupado="ocupado" rotulo="Tipo, ocupado" />
            <NuLinkSeta tom="tinta" @click="trocarOcupado">{{ ocupado ? 'Ocupado…' : 'Simular 1,6s ocupado' }}</NuLinkSeta>
          </div>
          <p class="pec__rot">largo (divide igual)</p>
          <NuTrilho v-model="lenteLarga" :opcoes="LENTES" largo rotulo="Lentes, largo" />
        </div>
        <div class="pec__sup pec__sup--carvao">
          <p class="pec__rot">carvão · escuro m</p>
          <NuTrilho id="pec-esc" v-model="periodoEsc" :opcoes="PERIODOS" tom="escuro" rotulo="Período (escuro m)" />
          <p class="pec__rot">escuro p</p>
          <NuTrilho id="pec-esc-p" v-model="periodoEscP" :opcoes="PERIODOS" tom="escuro" tamanho="p" rotulo="Período (escuro p)" />
          <p class="pec__rot">escuro m · largo no celular</p>
          <NuTrilho v-model="periodoEsc" :opcoes="PERIODOS" tom="escuro" largo="celular" rotulo="Período (largo no celular)" />
        </div>
      </div>
      <div class="pec__sup pec__sup--creme pec__estreito">
        <p class="pec__rot">não cabe: rola de lado por dentro, as pontas esmaecem, a escolhida vem para a vista</p>
        <NuTrilho id="pec-muitos" v-model="muitos" :opcoes="MUITOS" rotulo="Categorias" />
      </div>
    </section>

    <!-- ————— NuLinkSeta ————— -->
    <section id="link" class="pec__sec">
      <h2 class="pec__h2">NuLinkSeta</h2>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--creme">
          <p class="pec__rot">azul (padrão) · tinta · button · desabilitado</p>
          <p class="pec__links">
            <NuLinkSeta id="pec-link" to="/teses">Ver todas as teses</NuLinkSeta>
            <NuLinkSeta to="/rankings" tom="tinta">Abrir os rankings</NuLinkSeta>
            <NuLinkSeta>Ler tudo</NuLinkSeta>
            <NuLinkSeta disabled>Indisponível</NuLinkSeta>
          </p>
          <p class="pec__texto">No meio do texto o alvo cresce para 44px sem empurrar a linha: <NuLinkSeta to="/glossario">o glossário</NuLinkSeta> explica cada termo, e a linha de baixo fica onde estava.</p>
        </div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">externo (outra aba, seta diagonal)</p>
          <p class="pec__links">
            <NuLinkSeta href="https://www.b3.com.br" externo>Site da B3</NuLinkSeta>
            <NuLinkSeta href="https://www.gov.br/cvm" externo tom="tinta">Fonte: CVM</NuLinkSeta>
          </p>
        </div>
        <div class="pec__sup pec__sup--carvao">
          <p class="pec__rot">claro (sobre carvão)</p>
          <p class="pec__links">
            <NuLinkSeta id="pec-link-claro" to="/carteira" tom="claro">Abrir a carteira</NuLinkSeta>
            <NuLinkSeta href="https://www.b3.com.br" externo tom="claro">Site da B3</NuLinkSeta>
          </p>
        </div>
      </div>
    </section>

    <!-- ————— NuMais + NuAcordeao ————— -->
    <section id="acordeao" class="pec__sec">
      <h2 class="pec__h2">NuMais e NuAcordeao</h2>
      <div class="pec__grade">
        <div class="pec__sup pec__sup--creme">
          <p class="pec__rot">NuMais 28 · 32 · 36, fechado e aberto</p>
          <div class="pec__mais">
            <NuMais :tamanho="28" /><NuMais :tamanho="32" /><NuMais :tamanho="36" />
            <NuMais :tamanho="28" aberto /><NuMais :tamanho="32" aberto /><NuMais :tamanho="36" aberto />
          </div>
          <p class="pec__rot">no &lt;details&gt; (gira sozinho)</p>
          <details class="pec__det" open><summary>Fontes do relatório <NuMais :tamanho="28" /></summary><p class="pec__legenda">B3, CVM, relatórios trimestrais.</p></details>
        </div>
        <div class="pec__sup pec__sup--branco">
          <p class="pec__rot">NuAcordeao (v-model:aberto, fio)</p>
          <NuAcordeao id="pec-acordeao" v-model:aberto="aberto1" fio>
            <template #titulo>Como a Aportou lê a carteira?</template>
            <p class="pec__p">Ela junta as contas conectadas, separa por classe e mostra o que mudou desde ontem, com a data de cada número.</p>
          </NuAcordeao>
          <NuAcordeao v-model:aberto="aberto2" fio :tamanho-mais="28">
            <template #titulo>E se uma conta parar de atualizar?</template>
            <p class="pec__p">O aviso aparece no topo da carteira, com o botão para reconectar.</p>
          </NuAcordeao>
          <NuAcordeao fio como="h3">
            <template #titulo>Sem v-model, como h3</template>
            <p class="pec__p">Guarda o próprio estado.</p>
          </NuAcordeao>
        </div>
        <div class="pec__sup pec__sup--carvao">
          <p class="pec__rot">NuMais tom="claro" sobre carvão</p>
          <div class="pec__mais"><NuMais tom="claro" :tamanho="28" /><NuMais tom="claro" /><NuMais tom="claro" :tamanho="36" aberto /></div>
        </div>
      </div>
      <div class="pec__sup pec__sup--creme">
        <p class="pec__rot">NuFaqAccordion (agora com o NuAcordeao por dentro)</p>
        <NuFaqAccordion :items="FAQ" :schema="false" />
      </div>
    </section>

    <!-- ————— classes globais ————— -->
    <section id="classes" class="pec__sec">
      <h2 class="pec__h2">.nu-cartao, .nu-num, .nu-legenda</h2>
      <div class="pec__cartoes">
        <div class="nu-cartao pec__cartao"><p class="pec__rot">.nu-cartao</p><p class="nu-num pec__num">R$ 340.826</p><p class="nu-legenda">fechamento de 06/11 · B3</p></div>
        <div class="nu-cartao nu-cartao--branco pec__cartao"><p class="pec__rot">.nu-cartao--branco</p><p class="nu-num pec__num">117%</p><p class="nu-legenda">do CDI em 12 meses</p></div>
        <NuxtLink to="/teses" class="nu-cartao nu-cartao--vivo pec__cartao" id="pec-vivo"><p class="pec__rot">.nu-cartao--vivo (link)</p><p class="nu-num pec__num">8 ativos</p><p class="nu-legenda">sobe 2px no hover, afunda ao apertar</p></NuxtLink>
      </div>
      <p class="pec__nota">.nu-sr: <span class="nu-sr">texto só para o leitor de tela</span>(há um texto escondido aqui, só para o leitor de tela).</p>
    </section>

    <!-- ————— v-revelar ————— -->
    <section id="revelar" class="pec__sec pec__sec--revelar">
      <h2 v-revelar class="pec__h2">v-revelar</h2>
      <p v-revelar class="pec__nota">Abaixo da dobra: entra ao chegar perto (720ms, de 14px abaixo e desfocado até o lugar). O que já está na tela ao abrir a página fica parado.</p>
      <ul v-revelar="{ alvo: 'filhos', passo: 60 }" class="pec__cartoes pec__lista">
        <li v-for="c in CARTOES" :key="c" class="nu-cartao pec__cartao"><p class="nu-num pec__num">{{ c }}</p><p class="nu-legenda">filho em cascata (60ms; para no 8º)</p></li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.pec { min-height: 100vh; padding: 0 var(--nu-coluna) 160px; background: var(--nu-page); color: var(--nu-ink); }
.pec__topo { padding: 56px 0 24px; }
.pec__h1 { margin: 16px 0 0; font-size: var(--nu-fs-h2); font-weight: var(--nu-w-display); letter-spacing: var(--nu-ls-display); line-height: 1; }
.pec__dek { margin: 16px 0 0; max-width: 62ch; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-texto); line-height: 1.45; }
.pec__sec { padding: 40px 0; border-top: 1px solid var(--nu-line); }
.pec__sec--revelar { margin-top: 70vh; }
.pec__h2 { margin: 0 0 8px; font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; }
.pec__nota { margin: 0 0 20px; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); }
.pec__nota code { font-size: .95em; }
.pec__grade { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr)); gap: 16px; }
.pec__sup { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; min-width: 0; padding: 24px; border-radius: var(--nu-r-cartao-g); }
.pec__sup--creme { background: var(--nu-page); box-shadow: inset 0 0 0 1px var(--nu-line-2); }
.pec__sup--branco { background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); }
.pec__sup--carvao { background: var(--nu-ink); color: var(--nu-white); box-shadow: var(--nu-shadow-escuro); }
.pec__sup--branco :deep(.nac) { align-self: stretch; }
.pec__estreito { max-width: 420px; margin-top: 16px; }
.pec__sup--creme + .pec__sup--creme, .pec__grade + .pec__sup { margin-top: 16px; }
.pec__sup--creme :deep(.nfa) { align-self: stretch; }
.pec__rot { margin: 8px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.pec__sup--carvao .pec__rot { color: var(--nu-on-dark-2); }
.pec__rot:first-child { margin-top: 0; }
.pec__linha { display: flex; align-items: center; flex-wrap: wrap; gap: 12px 20px; width: 100%; }
.pec__legenda { margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); }
.pec__selos { display: flex; flex-wrap: wrap; gap: 8px; }
.pec__texto { margin: 0; max-width: 56ch; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.6; }
.pec__links { display: flex; flex-wrap: wrap; gap: 8px 28px; margin: 0; font-size: 15px; }
.pec__mais { display: flex; align-items: center; gap: 12px; }
.pec__det summary { display: flex; align-items: center; gap: 12px; cursor: pointer; list-style: none; font-weight: var(--nu-w-medio); }
.pec__det summary::-webkit-details-marker { display: none; }
.pec__p { margin: 0; }
.pec__cartoes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 16px; margin: 0; padding: 0; list-style: none; }
.pec__cartao { display: block; padding: 24px; color: inherit; }
#classes .pec__nota { margin-top: 20px; }
.pec__indice { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; }
.pec__pilha { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.pec__topo-tab { font-size: 15px; font-weight: var(--nu-w-medio); }
.pec__cartao-p { padding: 20px 24px; display: flex; flex-direction: column; gap: 12px; min-width: 0; }
.pec__calor { margin-top: 8px; }
.pec__calor td { height: 40px; padding: 0 8px; }
.pec__grade-k1 { margin: 8px -24px -20px; }
.pec__sem-regua.pec__sem-regua { padding: 0; margin-top: 0; }
.pec__cartao-link { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px; font-weight: var(--nu-w-medio); }
.pec__veja { margin-top: 32px; }
.pec__estreito-s { width: 100%; max-width: 320px; }
.pec__fecho { padding-inline: 0; padding-block: 24px 0; }
.pec__campos { gap: 16px; }
.pec__campo { display: flex; flex-direction: column; gap: 8px; width: 100%; font-size: 14px; font-weight: var(--nu-w-medio); }
.pec__azul { background: var(--nu-azul-fundo); color: var(--nu-white); }
.pec__azul .pec__rot { color: var(--nu-azul-apoio); }
.pec__artigo { margin-top: 24px; padding: 0 0 24px; }
.pec__prosa { margin-top: 32px; }
.pec__enxuto { margin-inline: calc(var(--nu-coluna) * -1); }
.pec__sup :deep(.nba) { margin: 4px 0; }
.pec__num { margin: 8px 0 4px; font-size: 32px; font-weight: var(--nu-w-display); line-height: 1.1; }
</style>
