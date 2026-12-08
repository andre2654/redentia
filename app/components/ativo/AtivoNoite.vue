<script setup lang="ts">
// /asset na moldura nova (A1Ativo e A1Ativo_cel, 07/12/2026). O arquivo
// guarda o nome da direção de 03/11 ("A noite") para não espalhar churn; o
// desenho agora é o do quadro do canvas site-inteiro:
//  1. o topo azul (TopoAzul): o H1, o preço, a variação, a distância até o
//     teto de Bazin, o "Seguir" e a linha de borda a borda com a mira, o
//     arrasto que mede, os períodos e o teclado de sempre;
//  2. a conversa mora no lançador do canto (ChatCanto, 08/12/2026): o papel vai
//     anexado e as perguntas prontas aparecem no vazio do painel;
//  3. os três cartões: preço teto, proventos de 12 meses, números do dia;
//  4. sobre a empresa, indicadores, histórico de proventos (por ano e por
//     data com) com a conta do teto, e as perguntas com as empresas do setor e
//     o "veja também" ao lado;
//  5. decisão do dono: nada do que a página tinha sai. O que o quadro não
//     mostra (o resumo factual, os números da empresa com os selos e as notas,
//     o raio-X do ETF ou o fundo, os proventos com o simulador, a análise, o
//     resto do editorial, as teses, as notícias e a cadeia) fica em sanfonas
//     fechadas abaixo do desenho, na ordem de antes, com os mesmos títulos.
// SEO: o <title>, as metas, o H1, o JSON-LD (o FAQPage do AtivoPerguntas) e
// os links internos são os de antes; scripts/seo-paridade-ativo.mjs confere.
// A barra de seções que grudava saiu com o desenho novo (não era conteúdo).
import type { AtivoDirecaoVM } from '~/composables/useAtivoDirecao'
import AcaoEtfXray from '~/components/acao/AcaoEtfXray.vue'
import AcaoFundInfo from '~/components/acao/AcaoFundInfo.vue'
import CadeiaRazao from '~/components/ativo/cadeia/CadeiaRazao.vue'
import TopoAzul from '~/components/ativo/topo/TopoAzul.vue'
import { dataDoProvento } from '~/utils/ativoA1'

const props = defineProps<{ vm: AtivoDirecaoVM }>()
const { v, a, t, contexto, contextoGrafico, tituloGrafico, legenda, linhas, cartoes, var12, perguntas, links } = useAtivoDirecao(() => props.vm)
const tesesTitulo = computed(() => (a.value.theses.length === 1 ? `${t.value} faz parte de 1 tese.` : `${t.value} faz parte de ${a.value.theses.length} teses.`))
const nome = computed(() => a.value.hero.companyLine.replace(` · ${t.value}`, ''))
// as seções do editorial depois da primeira (que é o "Sobre" do desenho novo)
const restoDoEditorial = computed(() => a.value.editorial?.sections.slice(1) ?? [])

// a conversa (o lançador do canto): o papel anexado e as perguntas prontas (até três, as do topo de antes)
useChatDaPagina(() => ({
  contexto: { rotulo: nome.value, ticker: a.value.kind === 'crypto' ? undefined : t.value, chat: contexto.value },
  sugestoes: perguntas.value.slice(0, 3),
}))

// o "Veja também" do quadro leva o simulador quando ele cobre o papel
const vejaTambem = computed(() => {
  const l = [...links.value]
  if (a.value.simuladorHref && !l.some((x) => x.href === a.value.simuladorHref)) l.push({ href: a.value.simuladorHref, label: 'Simulador de ações e dividendos' })
  return l
})
const temIndicadores = computed(() => cartoes.value.some((c) => c.kind === 'metric'))
const temPerguntas = computed(() => !!(a.value.editorial?.faq.length || a.value.resumo?.faq.length))
// o rótulo da sanfona do editorial (os H2 de dentro ficam como estão): "A tese, os riscos, os pares e a história"
const rotuloDoEditorial = computed(() => {
  const h = restoDoEditorial.value.map((s, i) => (i === 0 ? s.heading : s.heading.charAt(0).toLowerCase() + s.heading.slice(1)))
  return h.length > 1 ? `${h.slice(0, -1).join(', ')} e ${h[h.length - 1]}` : (h[0] ?? '')
})
const fontes = computed(() => {
  const p: string[] = []
  if (a.value.dataDate) p.push(`Cotação: ${a.value.hero.exchangeLabel || 'B3'}, pregão de ${dataDoProvento(a.value.dataDate)}${a.value.hero.metaLine ? ` (${a.value.hero.metaLine})` : ''}.`)
  if (a.value.dividends) p.push('Proventos: avisos de proventos da B3.')
  if (temIndicadores.value) p.push('Indicadores: últimos 12 meses.')
  return p
})
</script>

<template>
  <div class="an">
    <div id="cotacao">
      <TopoAzul
        :a="a" :t="t" :series="v.series" :range="v.range" :range-loading="v.rangeLoading" :position="v.position"
        :renamed-from="v.renamedFrom" :seguivel="v.seguivel" :titulo-grafico="tituloGrafico" :legenda="legenda"
        :contexto="contexto" :contexto-grafico="contextoGrafico"
        @periodo="v.setRange"
      />
    </div>

    <div class="an__coluna">

      <AtivoCartoes :a="a" :t="t" :var12="var12" :linhas="linhas" class="an__cartoes" />

      <div class="an__secoes">
        <AtivoSobre :a="a" :t="t" :nome="nome" :linhas="linhas" class="an__sec" />
        <AtivoIndicadoresGrade v-if="temIndicadores" :a="a" :t="t" :cartoes="cartoes" class="an__sec" />
        <AtivoHistorico v-if="a.dividends && a.dividends.bars.length" :a="a" :t="t" :nome="nome" :linhas="linhas" :dividendos-href="v.dividendosHref" class="an__sec" />

        <section id="perguntas" class="an__sec an__perguntas" :class="{ 'an__perguntas--so-lado': !temPerguntas }">
          <AtivoPerguntas v-if="temPerguntas" :ticker="t" :editorial="a.editorial" :resumo="a.resumo" />
          <aside class="an__lado">
            <AtivoLado v-if="a.pares" :pares="a.pares" />
            <AtivoVejaTambem :links="vejaTambem" :visiveis="6" :colunas="temPerguntas ? 1 : 2" class="an__veja" />
            <SeguirGancho v-if="v.seguivel" :atual="t" surface="cream" class="an__gancho" />
          </aside>
        </section>

        <!-- o que o quadro não mostra: tudo continua no HTML, fechado, na ordem de antes (NuAcordeao: o conteúdo fica no DOM) -->
        <section class="an__sec an__mais" aria-labelledby="an-mais">
          <p id="an-mais" class="nu-secao__rotulo nu-secao__rotulo--cinza an__mais-r">Mais sobre {{ t }}</p>

          <div class="an__sanfonas">
            <div v-if="a.resumo" class="an__sanfona">
              <AtivoResumo :ticker="t" :resumo="a.resumo" plano />
            </div>

            <NuAcordeao v-if="cartoes.length" id="indicadores" fio nivel="h2" class="an__sanfona">
              <template #titulo>{{ a.fundHeading[0] }} {{ a.fundHeading[1] }}</template>
              <p class="an__q">{{ a.fundSub }}</p>
              <AtivoIndicadores :perfil="a.perfil" :cartoes="cartoes" forma="grade" />
            </NuAcordeao>

            <NuAcordeao v-if="a.etfXray || a.fundInfo" id="carteira" fio class="an__sanfona">
              <template #titulo>{{ a.etfXray ? 'Dentro do ETF' : 'O fundo' }}</template>
              <AcaoEtfXray v-if="a.etfXray" :ticker="t" :xray="a.etfXray" embutido />
              <AcaoFundInfo v-else-if="a.fundInfo" :info="a.fundInfo" embutido />
            </NuAcordeao>

            <NuAcordeao v-if="a.dividends" id="dividendos" fio nivel="h2" class="an__sanfona">
              <template #titulo>{{ a.dividends.heading[0] }} {{ a.dividends.heading[1] }}</template>
              <AtivoProventos
                :ticker="t" :dividends="a.dividends" :position="v.position" :simulador-href="a.simuladorHref"
                :quanto-rende-href="v.quantoRendeHref" :dividendos-href="v.dividendosHref"
              />
            </NuAcordeao>

            <NuAcordeao v-if="a.ai" id="analise" v-contexto-chat="{ id: `analise:${t}`, tipo: 'grafico', rotulo: `O que a Aportou vê · ${t}` }" fio nivel="h2" class="an__sanfona">
              <template #titulo>O que a Aportou vê.</template>
              <AtivoLeitura :ticker="t" :ai="a.ai" />
            </NuAcordeao>

            <NuAcordeao v-if="restoDoEditorial.length" id="editorial" fio class="an__sanfona">
              <template #titulo>{{ rotuloDoEditorial }}</template>
              <div class="an__prosa"><AtivoProsa :ticker="t" :secoes="restoDoEditorial" /></div>
            </NuAcordeao>

            <NuAcordeao v-if="a.theses.length" id="teses" v-contexto-chat="{ id: `teses:${t}`, tipo: 'tese', rotulo: `Teses com ${t}`, texto: `${tesesTitulo}\n${a.theses.map((x) => `${x.title}: ${x.roleStrong}${x.roleRest}`).join('\n')}` }" fio nivel="h2" class="an__sanfona">
              <template #titulo>{{ tesesTitulo }}</template>
              <div class="an__prosa"><AtivoTeses :theses="a.theses" /></div>
            </NuAcordeao>

            <NuAcordeao v-if="a.news" id="noticias" v-contexto-chat="{ id: `noticias:${t}`, tipo: 'noticia', rotulo: `Notícias de ${t}` }" fio nivel="h2" class="an__sanfona">
              <template #titulo>{{ t }} no noticiário.</template>
              <div class="an__prosa">
                <p class="an__q">O que saiu sobre {{ t }}, com a variação do papel no dia de cada notícia.</p>
                <AtivoNoticias :news="a.news" />
              </div>
            </NuAcordeao>

            <NuAcordeao v-if="a.cadeia" id="cadeia" fio class="an__sanfona">
              <template #titulo>De quem compra e para quem vende</template>
              <CadeiaRazao :cadeia="a.cadeia" :nome="a.name" :ticker="t" tom="creme" embutido />
            </NuAcordeao>
          </div>
        </section>
      </div>

      <NuPeMeta :fontes="fontes" aviso="Não é recomendação de compra ou venda." fim class="an__fonte" />
    </div>
  </div>
</template>

<style scoped>
/* segunda passada (08/12/2026): o respiro entre os blocos é o token de páginas de
   dados (--nu-respiro-bloco, 72/48), com o fio do quadro A1 e 40 até o título;
   as sanfonas do fim são o NuAcordeao da base (título 18/600, o "+" do NuMais),
   sem faixa nem título repetido por dentro; o pé é o NuPeMeta. */
.an { background: var(--nu-page); }
.an__coluna { padding: 0 var(--nu-coluna); }
/* os cartões logo depois do azul (a conversa saiu para o lançador do canto) */
.an__cartoes { margin-top: 48px; }
.an__sec { margin-top: var(--nu-respiro-bloco); border-top: 1px solid var(--nu-painel-fio); padding-top: 40px; scroll-margin-top: 16px; }

.an__perguntas { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 64px; align-items: start; }
/* sem perguntas (cripto), o lado ocupa a linha e a lista corre em duas colunas */
.an__perguntas--so-lado { grid-template-columns: minmax(0, 1fr); }
.an__lado { display: flex; flex-direction: column; gap: 40px; min-width: 0; }

.an__mais-r { margin-bottom: 8px; }
.an__sanfonas { border-top: 1px solid var(--nu-painel-fio); }
.an__sanfona { scroll-margin-top: 16px; }
.an__sanfona :deep(.nac__titulo) { font-size: var(--nu-fs-lg); font-weight: var(--nu-w-medio); }
.an__q { margin: 0 0 20px; max-width: 60ch; color: var(--nu-gray); font-size: 16px; line-height: 1.5; }
.an__prosa { max-width: 760px; }

@media (max-width: 1023px) {
  .an__cartoes { margin-top: 32px; }
  .an__sec { padding-top: 32px; }
  .an__perguntas { grid-template-columns: minmax(0, 1fr); gap: 48px; }
}
</style>
