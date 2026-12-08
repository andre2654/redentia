<script setup lang="ts">
// /asset na moldura nova (A1Ativo e A1Ativo_cel, 07/12/2026). O arquivo
// guarda o nome da direção de 03/11 ("A noite") para não espalhar churn; o
// desenho agora é o do quadro do canvas site-inteiro:
//  1. o topo azul (TopoAzul): o H1, o preço, a variação, a distância até o
//     teto de Bazin, o "Seguir" e a linha de borda a borda com a mira, o
//     arrasto que mede, os períodos e o teclado de sempre;
//  2. a caixa de conversa encaixada no pé do azul, com o papel no seletor e
//     duas perguntas prontas embaixo;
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
import type { SugestaoDaConversa } from '~/components/nu/NuConversa.vue'
import AcaoEtfXray from '~/components/acao/AcaoEtfXray.vue'
import AcaoFundInfo from '~/components/acao/AcaoFundInfo.vue'
import CadeiaRazao from '~/components/ativo/cadeia/CadeiaRazao.vue'
import TopoAzul from '~/components/ativo/topo/TopoAzul.vue'
import { dataDoProvento } from '~/utils/ativoA1'

const props = defineProps<{ vm: AtivoDirecaoVM }>()
const { v, a, t, contexto, contextoGrafico, tituloGrafico, legenda, linhas, cartoes, var12, perguntas, abrirCom, links } = useAtivoDirecao(() => props.vm)
const tesesTitulo = computed(() => (a.value.theses.length === 1 ? `${t.value} faz parte de 1 tese.` : `${t.value} faz parte de ${a.value.theses.length} teses.`))
const nome = computed(() => a.value.hero.companyLine.replace(` · ${t.value}`, ''))
// as seções do editorial depois da primeira (que é o "Sobre" do desenho novo)
const restoDoEditorial = computed(() => a.value.editorial?.sections.slice(1) ?? [])

// a conversa: o papel no seletor, as perguntas prontas embaixo (até três, as do topo de antes) e três exemplos no campo vazio
const sugestoes = computed<SugestaoDaConversa[]>(() => perguntas.value.slice(0, 3).map((texto) => ({ texto, ticker: t.value })))
const exemplos = computed(() => {
  const ex: string[] = []
  if (a.value.dividends) ex.push(`Quanto ${a.value.kind === 'fii' ? `o ${t.value}` : `a ${nome.value}`} pagou por ${a.value.kind === 'fii' ? 'cota' : 'ação'} nos últimos 5 anos`)
  ex.push(`O que mexe com o preço de ${t.value}`)
  if (a.value.precoTeto) ex.push(`Como se calcula o preço teto de ${t.value}`)
  return ex.slice(0, 3)
})
const contextoConversa = computed(() => ({ rotulo: nome.value, ticker: a.value.kind === 'crypto' ? undefined : t.value, chat: contexto.value }))

// o "Veja também" do quadro leva o simulador quando ele cobre o papel
const vejaTambem = computed(() => {
  const l = [...links.value]
  if (a.value.simuladorHref && !l.some((x) => x.href === a.value.simuladorHref)) l.push({ href: a.value.simuladorHref, label: 'Simulador de ações e dividendos' })
  return l
})
const temIndicadores = computed(() => cartoes.value.some((c) => c.kind === 'metric'))
const fonte = computed(() => {
  const p: string[] = []
  if (a.value.dataDate) p.push(`Cotação: ${a.value.hero.exchangeLabel || 'B3'}, pregão de ${dataDoProvento(a.value.dataDate)}${a.value.hero.metaLine ? ` (${a.value.hero.metaLine})` : ''}.`)
  if (a.value.dividends) p.push('Proventos: avisos de proventos da B3.')
  if (temIndicadores.value) p.push('Indicadores: últimos 12 meses.')
  return p.join(' ')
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
      <div class="an__conversa">
        <NuConversa encaixada sugestoes-no-celular="pilha" :contexto="contextoConversa" :sugestoes="sugestoes" :exemplos="exemplos" />
      </div>

      <AtivoCartoes :a="a" :t="t" :var12="var12" :linhas="linhas" class="an__cartoes" />

      <div class="an__secoes">
        <AtivoSobre :a="a" :t="t" :nome="nome" :linhas="linhas" class="an__sec" />
        <AtivoIndicadoresGrade v-if="temIndicadores" :a="a" :t="t" :cartoes="cartoes" class="an__sec" />
        <AtivoHistorico v-if="a.dividends && a.dividends.bars.length" :a="a" :t="t" :nome="nome" :linhas="linhas" :dividendos-href="v.dividendosHref" class="an__sec" />

        <section id="perguntas" class="an__sec an__perguntas">
          <AtivoPerguntas :ticker="t" :editorial="a.editorial" :resumo="a.resumo" @perguntar="abrirCom()" />
          <aside class="an__lado">
            <AtivoLado v-if="a.pares" :pares="a.pares" />
            <AtivoVejaTambem :links="vejaTambem" :visiveis="6" class="an__veja" />
            <SeguirGancho v-if="v.seguivel" :atual="t" surface="cream" class="an__gancho" />
          </aside>
        </section>

        <!-- o que o quadro não mostra: tudo continua no HTML, fechado, na ordem de antes -->
        <section class="an__sec an__mais" aria-labelledby="an-mais">
          <p id="an-mais" class="an__mais-r">Mais sobre {{ t }}</p>

          <div v-if="a.resumo" class="an__sanfona an__sanfona--resumo">
            <AtivoResumo :ticker="t" :resumo="a.resumo" plano />
          </div>

          <details v-if="cartoes.length" id="indicadores" class="an__sanfona">
            <summary class="an__sum"><h2 class="an__h2">{{ a.fundHeading[0] }} {{ a.fundHeading[1] }}</h2><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo">
              <p class="an__q">{{ a.fundSub }}</p>
              <AtivoIndicadores :perfil="a.perfil" :cartoes="cartoes" forma="grade" />
            </div>
          </details>

          <details v-if="a.etfXray || a.fundInfo" id="carteira" class="an__sanfona">
            <summary class="an__sum"><span class="an__h2">{{ a.etfXray ? 'Dentro do ETF' : 'O fundo' }}</span><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo an__corpo--embutida">
              <AcaoEtfXray v-if="a.etfXray" :ticker="t" :xray="a.etfXray" />
              <AcaoFundInfo v-else-if="a.fundInfo" :info="a.fundInfo" />
            </div>
          </details>

          <details v-if="a.dividends" id="dividendos" class="an__sanfona">
            <summary class="an__sum"><h2 class="an__h2">{{ a.dividends.heading[0] }} {{ a.dividends.heading[1] }}</h2><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo">
              <AtivoProventos
                :ticker="t" :dividends="a.dividends" :position="v.position" :simulador-href="a.simuladorHref"
                :quanto-rende-href="v.quantoRendeHref" :dividendos-href="v.dividendosHref"
              />
            </div>
          </details>

          <details v-if="a.ai" id="analise" v-contexto-chat="{ id: `analise:${t}`, tipo: 'grafico', rotulo: `O que a Aportou vê · ${t}` }" class="an__sanfona">
            <summary class="an__sum"><h2 class="an__h2">O que a Aportou vê.</h2><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo"><AtivoLeitura :ticker="t" :ai="a.ai" @conversar="abrirCom()" /></div>
          </details>

          <details v-if="restoDoEditorial.length" id="editorial" class="an__sanfona">
            <summary class="an__sum"><span class="an__h2">{{ restoDoEditorial.map((s) => s.heading).join(', ') }}</span><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo an__corpo--prosa"><AtivoProsa :ticker="t" :secoes="restoDoEditorial" /></div>
          </details>

          <details v-if="a.theses.length" id="teses" v-contexto-chat="{ id: `teses:${t}`, tipo: 'tese', rotulo: `Teses com ${t}`, texto: `${tesesTitulo}\n${a.theses.map((x) => `${x.title}: ${x.roleStrong}${x.roleRest}`).join('\n')}` }" class="an__sanfona">
            <summary class="an__sum"><h2 class="an__h2">{{ tesesTitulo }}</h2><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo an__corpo--prosa"><AtivoTeses :theses="a.theses" /></div>
          </details>

          <details v-if="a.news" id="noticias" v-contexto-chat="{ id: `noticias:${t}`, tipo: 'noticia', rotulo: `Notícias de ${t}` }" class="an__sanfona">
            <summary class="an__sum"><h2 class="an__h2">{{ t }} no noticiário.</h2><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo an__corpo--prosa">
              <p class="an__q">O que saiu sobre {{ t }}, com a variação do papel no dia de cada notícia.</p>
              <AtivoNoticias :news="a.news" />
            </div>
          </details>

          <details v-if="a.cadeia" id="cadeia" class="an__sanfona">
            <summary class="an__sum"><span class="an__h2">De quem compra e para quem vende</span><NuMais :tamanho="32" class="an__mais-ic" /></summary>
            <div class="an__corpo an__corpo--embutida"><CadeiaRazao :cadeia="a.cadeia" :nome="a.name" :ticker="t" tom="creme" /></div>
          </details>
        </section>
      </div>

      <footer class="an__fonte">
        <span>{{ fonte }}</span>
        <span class="an__aviso">Não é recomendação de compra ou venda.</span>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.an { background: var(--nu-page); }
.an__coluna { padding: 0 var(--nu-coluna) 56px; }
/* a caixa sobe sobre o pé do azul (encaixada: o NuConversa já faz o -56/-36) */
.an__conversa { position: relative; z-index: 2; }
.an__cartoes { margin-top: 34px; }
.an__secoes { display: flex; flex-direction: column; gap: 80px; margin-top: 80px; }
.an__sec { border-top: 1px solid var(--nu-lateral-fio); padding-top: 40px; scroll-margin-top: 16px; }

.an__perguntas { display: grid; grid-template-columns: minmax(0, 1fr) 352px; gap: 64px; align-items: start; }
.an__lado { display: flex; flex-direction: column; gap: 34px; padding-top: 4px; min-width: 0; }

/* as sanfonas: um fio, o título em peso de texto e o "+" que gira; fechadas no servidor, com tudo dentro */
.an__mais-r { margin: 0 0 14px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-placeholder); }
.an__sanfona { border-top: 1px solid var(--nu-lateral-fio); scroll-margin-top: 16px; }
.an__sanfona:last-child { border-bottom: 1px solid var(--nu-lateral-fio); }
.an__sum {
  position: relative; display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 64px; padding: 12px 0;
  cursor: pointer; list-style: none; -webkit-tap-highlight-color: transparent;
}
.an__sum::-webkit-details-marker { display: none; }
.an__h2 { margin: 0; font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.25; color: var(--nu-ink); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.an__sum:hover .an__h2 { color: var(--nu-blue-text); }
.an__sum:hover .an__mais-ic { background: var(--nu-blue); }
.an__sum:focus-visible { outline: none; }
.an__sum:focus-visible::after { content: ''; position: absolute; inset: 6px -8px; border-radius: var(--nu-r-chip); pointer-events: none; outline: 3px solid var(--nu-blue); }
.an__corpo { padding: 4px 0 40px; }
.an__corpo--prosa { max-width: 760px; }
.an__q { margin: 0 0 20px; max-width: 60ch; color: var(--nu-gray); font-size: 16px; line-height: 1.5; }
/* os blocos que vêm prontos com banda própria (raio-X do ETF, o fundo, a cadeia) entram sem a banda */
.an__corpo--embutida :deep(.axb), .an__corpo--embutida :deep(.afi), .an__corpo--embutida :deep(.crz) { background: transparent; padding-left: 0; padding-right: 0; }
.an__corpo--embutida :deep(.axb__title), .an__corpo--embutida :deep(.afi__title) { font-size: var(--nu-fs-h2-sm); font-weight: var(--nu-w-texto); }
/* Repasse da identidade (07/12/2026): o que mora nas sanfonas abre na mesma
   escala do resto da página. Dentro de uma sanfona o título de bloco é o de
   20px 600 (o título da sanfona já é o da seção); a cadeia não repete o
   título grande nem o rótulo em caixa alta (o texto continua no HTML); a
   manchete do noticiário desce para 22px. */
.an__corpo--embutida :deep(.crz) { padding-top: 0; padding-bottom: 8px; }
.an__corpo--embutida :deep(.crz__tipo) { display: none; }
.an__corpo--embutida :deep(.crz__h2) { margin-top: 0; font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.an__corpo--embutida :deep(.axb__title), .an__corpo--embutida :deep(.afi__title) { font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.an__corpo--prosa { --a-h2: var(--nu-fs-bloco); --a-h2-peso: var(--nu-w-medio); }
.an__corpo--prosa :deep(.aps__h2) { letter-spacing: -0.01em; line-height: 1.3; }
.an__corpo--prosa :deep(.ano__titulo) { font-size: 22px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1.25; }

.an__fonte { display: flex; justify-content: space-between; gap: 8px 24px; flex-wrap: wrap; margin-top: 64px; padding-top: 20px; border-top: 1px solid var(--nu-lateral-fio); font-size: 13px; line-height: 1.5; color: var(--nu-gray); }
.an__aviso { flex: none; }

@media (max-width: 1023px) {
  .an__cartoes { margin-top: 24px; }
  .an__secoes { gap: 56px; margin-top: 56px; }
  .an__sec { padding-top: 32px; }
  .an__perguntas { grid-template-columns: minmax(0, 1fr); gap: 48px; }
  .an__h2 { font-size: 18px; }
  .an__fonte { margin-top: 48px; }
  .an__aviso { flex: 1 1 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .an__h2 { transition: none; }
}
</style>
