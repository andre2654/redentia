<script setup lang="ts">
// Os rankings na home do visitante (31/10/2026, pedido do dono: "Quem mais
// subiu e caiu" sai da bolsa do dia e vira esta seção, "com mais rankings e
// com o botão para acessar os rankings, tipo ver todos embaixo"). Seis
// cartões, três nomes em cada, e o "Ver todos" de cada um:
//  - maiores altas e baixas entre as empresas do Ibovespa no último pregão
//    (o mesmo dado da bolsa do dia, useBolsaDoDia); o "Ver todos" leva ao
//    ranking do mês, que é o que o site tem;
//  - maiores dividend yields, Redentia Score e maiores empresas: o mesmo
//    pedido da prévia do /rankings (fetchRanking + rankingTable), então o 1º
//    daqui é o 1º da página;
//  - o cartão de todos os rankings.
// Nome da empresa antes do código, para quem está começando.
//
// Aportou (11/11/2026): a seção é a faixa quente (--nu-band) com os cartões
// brancos do contrato; abre com o eyebrow da marca; o estado da bolsa é um selo
// de raio 8 (o ponto não pulsa mais: animação sem fim só no anel do input e no
// esqueleto); as variações do dia são selos verde e vermelho; o cartão de todos
// os rankings é o painel azul da marca, com o corte gigante ao fundo. O
// "Redentia Score" passa a se chamar Aportou Score no texto (o slug
// /ranking/redentia-score e o campo da API não mudam).
//
// Robustez (11/11/2026, docs/aportou/robustez.md): as peças da base no lugar
// das feitas à mão: o estado da bolsa e as variações do dia são o NuSelo, o
// "Ver todos" é o NuLinkSeta (a seta que anda e o sublinhado que aparece). O
// cartão branco sobre a faixa leva a sombra de cartão branco (era a do creme).
// A linha sob o ponteiro ganha o fundo com o raio concêntrico do cartão e os
// fios em volta dela somem (o fundo não fica cortado por dois traços);
// apertada, escurece. A entrada é o v-revelar, em cascata de 60 ms.
import { RANKINGS } from '~/content/rankings/registry'
import { agoraEmSP, estadoDoPregao, quandoFoi } from '~/utils/pregao'
import { nomeDaEmpresa } from '~/utils/nomeB3'

const { bolsa } = await useBolsaDoDia()

const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const comSinal = (v: number) => (Math.abs(v) < 0.005 ? '0,00%' : `${v > 0 ? '+' : '−'}${nf2.format(Math.abs(v))}%`)

interface Linha { nome: string; ticker: string; valor: string; tom?: 'up' | 'down' }
interface Cartao { slug: string; titulo: string; sub: string; ver: string; linhas: Linha[]; aba?: 'acoes' }

// as altas e as baixas do dia, uma linha por empresa
const quando = computed(() => (bolsa.value?.ibov ? quandoFoi(bolsa.value.ibov.data) ?? '' : ''))
const doDia = computed<Cartao[]>(() => {
  const acoes = bolsa.value?.acoes ?? []
  if (acoes.length < 6) return []
  const umaPorEmpresa = (lista: typeof acoes) => {
    const vistas = new Set<string>()
    return lista.filter((a) => (vistas.has(a.empresa) ? false : (vistas.add(a.empresa), true))).slice(0, 3)
  }
  const ordem = [...acoes].sort((a, b) => b.pct - a.pct)
  const linha = (a: (typeof acoes)[number]): Linha => ({ nome: a.empresa, ticker: a.ticker, valor: comSinal(a.pct), tom: a.pct < 0 ? 'down' : 'up' })
  const sub = `Entre as ${acoes.length} do Ibovespa, ${quando.value}`
  return [
    { slug: 'maiores-altas-mes', titulo: 'Maiores altas', sub, ver: 'Ver as altas do mês', linhas: umaPorEmpresa(ordem.filter((a) => a.pct > 0)).map(linha) },
    { slug: 'maiores-baixas-mes', titulo: 'Maiores baixas', sub, ver: 'Ver as baixas do mês', linhas: umaPorEmpresa([...ordem].reverse().filter((a) => a.pct < 0)).map(linha) },
  ]
})

// O nome dos rankings vem da B3 com um espaço só ("GRENDENE ON NM"); o
// nomeDaEmpresa separa os campos por dois. Antes, o nome limpo do Ibovespa.
const CLASSE = /\s+(?=(?:ON|PN|PNA|PNB|UNT|UNIT|NM|N1|N2|EJ|ED|EDJ|ES)\b)/
function nomeLimpo(bruto: string, ticker: string): string {
  const doIbov = bolsa.value?.acoes.find((a) => a.ticker === ticker)?.empresa
  return doIbov ?? nomeDaEmpresa(bruto.replace(CLASSE, '  '))
}

// os rankings da bolsa: o topo da própria página do ranking
// "Maiores empresas" fica nas ações (na aba Todos vêm os BDRs de Nvidia e Apple na frente)
const DA_BOLSA: { slug: string; titulo: string; sub: string; aba?: 'acoes' }[] = [
  { slug: 'maiores-dividend-yield', titulo: 'Maiores dividend yields', sub: 'Quanto pagaram em proventos, em 12 meses' },
  { slug: 'redentia-score', titulo: 'Aportou Score', sub: 'A nota de 0 a 100 da Aportou para cada empresa' },
  { slug: 'maiores-valor-mercado', titulo: 'Maiores empresas da bolsa', sub: 'Pelo valor de mercado, só ações', aba: 'acoes' },
]
const { data: daBolsa } = await useAsyncData('home:rankings', async () => {
  const lidos = await Promise.allSettled(DA_BOLSA.map(async (r) => {
    const meta = RANKINGS[r.slug]
    if (!meta) return null
    const resp = await fetchRanking(meta.endpoint, rankingFetchParams(meta, r.aba ?? 'todos'))
    const col = RANKING_COLUMNS[meta.primaryMetric]
    // uma linha por empresa (a Petrobras ON e a PN não ocupam duas das três)
    const vistas = new Set<string>()
    const linhas = rankingTable(resp.data ?? [], meta.columns, meta.primaryMetric, 50).rows
      .filter((row) => col.raw(row) != null)
      .map((row) => ({ nome: nomeLimpo(rankingName(row), rankingTicker(row)), ticker: rankingTicker(row), valor: col.format(row) }))
      .filter((l) => (vistas.has(l.nome) ? false : (vistas.add(l.nome), true)))
      .slice(0, 3)
    return linhas.length ? { ...r, ver: 'Ver todos', linhas } : null
  }))
  return lidos.map((x) => (x.status === 'fulfilled' ? x.value : null)).filter((x): x is Cartao => !!x)
})

const cartoes = computed<Cartao[]>(() => [...doDia.value, ...(daBolsa.value ?? [])])
/** o endereço do "Ver todos" (o mesmo de antes, em texto: o NuLinkSeta recebe string) */
const destino = (c: Cartao) => `/ranking/${c.slug}${c.aba ? `?type=${c.aba}` : ''}`
const totalDeRankings = Object.keys(RANKINGS).length

// o selo de tempo real: com a bolsa aberta, "Ao vivo" e a hora do dado (as
// altas e baixas se atualizam a cada minuto junto com a bolsa do dia, a B3
// entrega com 15 min de atraso); fechada, de qual pregão são os números
const agora = useState('home:bolsa-agora', () => Date.now())
const selo = computed(() => {
  const ib = bolsa.value?.ibov
  if (!ib) return null
  const hoje = new Date(agora.value)
  const aberta = estadoDoPregao(hoje).estado === 'aberta' && ib.data === agoraEmSP(hoje).iso
  const t = ib.asOf ? Date.parse(ib.asOf) : Number.NaN
  const hora = Number.isFinite(t) ? (() => { const { hora: h, minuto: m } = agoraEmSP(new Date(t)); return `${h}h${String(m).padStart(2, '0')}` })() : null
  if (aberta) return { vivo: true, texto: 'Ao vivo', detalhe: `${hora ? `atualizado às ${hora} · ` : ''}B3 com 15 min de atraso` }
  const dia = new Date(`${ib.data}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', timeZone: 'UTC' }).replace('-feira', '')
  return { vivo: false, texto: 'Bolsa fechada', detalhe: `números do pregão de ${dia}` }
})
</script>

<template>
  <!-- Segunda passada (08/12/2026): a seção de dados da página (título de 30 à esquerda, o rótulo sem caixa
       alta), cada ranking num cartão branco com a .nu-tabela compacta (a linha inteira é o link, a variação do
       dia em texto colorido, nunca selo cheio) e o cartão azul dos "N rankings" virou o "Ver todos" da seção.
       O H2, os H3, os textos e os links são os mesmos. -->
  <section v-if="cartoes.length" class="hrk nu-secao nu-secao--bloco" aria-labelledby="hrk-titulo">
    <div class="nu-secao__cabeca">
      <div class="hrk__cabeca">
        <p class="nu-secao__rotulo">A B3 em fila</p>
        <h2 id="hrk-titulo" class="nu-secao__titulo">Os rankings.</h2>
        <p class="nu-secao__dek">Quem mais sobe e cai no pregão, em tempo real, e os rankings da bolsa inteira.</p>
        <p v-if="selo" class="hrk__selo">
          <NuSelo :tom="selo.vivo ? 'verde' : 'neutro'" tamanho="p" :ponto="selo.vivo">{{ selo.texto }}</NuSelo><span>{{ selo.detalhe }}</span>
        </p>
      </div>
      <NuxtLink to="/rankings" class="nu-secao__mais" :aria-label="`Ver todos os rankings: ${totalDeRankings} rankings da bolsa, de dividendos a preço justo, atualizados todo dia.`">Ver todos os rankings</NuxtLink>
    </div>

    <div class="hrk__grade">
      <article
        v-for="c in cartoes" :key="c.slug"
        v-contexto-chat="{ id: `ranking:${c.slug}`, tipo: 'ranking', rotulo: rotuloCurto(`Ranking · ${c.titulo}`), texto: [c.titulo, c.sub, ...c.linhas.map((l, i) => `${i + 1}. ${l.ticker} (${l.nome}): ${l.valor}`)].filter(Boolean).join('\n') }"
        class="hrk__cartao nu-cartao-b"
      >
        <h3 class="hrk__nome">{{ c.titulo }}</h3>
        <p class="hrk__cartao-sub">{{ c.sub }}</p>
        <table class="nu-tabela nu-tabela--p hrk__tabela">
          <caption class="nu-sr-only">{{ c.titulo }}</caption>
          <tbody>
            <tr v-for="(l, i) in c.linhas" :key="l.ticker" class="nu-tabela__clicavel">
              <td class="nu-tabela__pos">{{ i + 1 }}</td>
              <th scope="row">
                <NuxtLink :to="`/asset/${l.ticker}`" class="nu-tabela__ativo nu-tabela__esticado">
                  <NuAssetLogo :ticker="l.ticker" :letter="l.ticker.charAt(0)" tile-bg="var(--nu-painel)" tile-fg="var(--nu-ink)" :size="32" :radius="8" decorativo />
                  <span class="nu-tabela__ativo-texto"><span class="nu-tabela__ativo-nome">{{ l.nome }}</span><span class="nu-tabela__ativo-codigo">{{ l.ticker }}</span></span>
                </NuxtLink>
              </th>
              <td class="nu-tabela__num" :class="l.tom ? (l.tom === 'down' ? 'nu-tabela__var--queda' : 'nu-tabela__var--alta') : 'nu-tabela__principal'">{{ l.valor }}</td>
            </tr>
          </tbody>
        </table>
        <p class="hrk__pe"><NuLinkSeta :to="destino(c)">{{ c.ver }}</NuLinkSeta></p>
      </article>
    </div>
    <p class="hrk__total">{{ totalDeRankings }} rankings da bolsa, de dividendos a preço justo, atualizados todo dia.</p>
  </section>
</template>

<style scoped>
.hrk { padding-inline: var(--nu-coluna); }
.hrk__cabeca { display: flex; flex-direction: column; gap: 8px; }
.hrk__selo { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 10px; margin: 4px 0 0; color: var(--nu-gray); font-size: 13px; }
.hrk__grade { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
/* sem órfão: no computador cada cartão ocupa 2 das 6 colunas (três por linha); com 5, os dois primeiros (altas e
   baixas) ocupam 3 */
@media (min-width: 1101px) {
  .hrk__grade { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .hrk__cartao { grid-column: span 2; }
  .hrk__grade:has(> :nth-child(5):last-child) > :nth-child(-n + 2),
  .hrk__grade:has(> :nth-child(4):last-child) > *,
  .hrk__grade:has(> :nth-child(2):last-child) > * { grid-column: span 3; }
}
.hrk__cartao { display: flex; flex-direction: column; min-width: 0; padding: 24px; }
.hrk__nome { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.hrk__cartao-sub { margin: 4px 0 8px; color: var(--nu-gray); font-size: 13px; line-height: 1.45; }
.hrk__tabela .nu-tabela__pos { width: 20px; padding-right: 8px; }
.hrk__tabela :is(th, td) { height: 52px; }
.hrk__tabela .nu-tabela__ativo-nome { max-width: 150px; }
.hrk__tabela .nu-tabela__num { white-space: nowrap; }
.hrk__pe { margin: auto 0 0; padding-top: 16px; }
.hrk__total { margin: 16px 0 0; color: var(--nu-gray); font-size: 13.5px; }
@media (max-width: 640px) { .hrk__grade { grid-template-columns: minmax(0, 1fr); } .hrk__cartao { padding: 20px; } }
</style>
