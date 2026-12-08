<script setup lang="ts">
/**
 * /calculadora/preco-teto/{metodo} — uma página por MÉTODO de valuation.
 * A rota [metodo].vue despacha: slug de método cai aqui; ticker cai em
 * CalcPrecoTetoTicker.vue. A matemática vem de ~/utils/preco-teto.
 * Aportou, 11/11/2026: a conta entrou no padrão das outras calculadoras
 * (CalcConta + a frase com os valores nos selos, CalcNumero, CalcBarras). Os
 * rótulos de antes são o título do painel de cada selo e seguem no HTML do
 * servidor em "Os dados desta conta". Os valores padrão da conta seguem a
 * página-mãe. O texto de cada método vive em preco-teto-metodos.ts.
 */
import { PRECO_TETO_METODOS, PRECO_TETO_METODO_SLUGS } from '~/content/calculadoras/preco-teto-metodos'
import { priceByMethod, metrics } from '~/utils/preco-teto'
import { linhaDiferencaPrecoTeto } from '~/utils/preco-teto-diferenca'

const { slug } = defineProps<{ slug: string }>()
// site novo (07/12/2026): o topo azul (o definePageMeta com azul e conversaPropria mora no [metodo].vue)
const { perfil } = useMoldura()
const m = PRECO_TETO_METODOS[slug]!

const CONTENT_VERSION = '2026-08-03'
const lastUpdatedISO = m.atualizado ?? CONTENT_VERSION
const lastUpdatedText = new Date(`${lastUpdatedISO}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const origin = useSiteOrigin()

/* ————— calculadora focada no método ————— */
// Defaults = o mesmo exemplo ITUB4 da página-mãe, pra os dois números baterem
// quando o usuário navega de uma pra outra.
const price = ref(28)
const lpa = ref(3.5)
const vpa = ref(18)
const dividend = ref(1.8)
const sectorPL = ref(10)
const growth = ref(0)

const usa = (campo: string) => m.inputs.includes(campo as (typeof m.inputs)[number])
// na frase, o último dado entra com "e"; os outros, com vírgula
const liga = (campo: string) => (m.inputs[m.inputs.length - 1] === campo ? ' e ' : ', ')

const resultado = computed(() => {
  const teto = priceByMethod(m.id, {
    price: price.value,
    lpa: lpa.value,
    vpa: vpa.value,
    dividend: dividend.value,
    sectorPL: sectorPL.value,
    dividendGrowth: growth.value / 100,
  })
  return metrics(teto, price.value)
})

const brl = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isFinite(v) ? v : 0)
const num = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
const tomDoSelo = { ok: 'ok', neutro: 'azul', alerta: 'falta' } as const

// o desenho: o preço atual de referência e o preço teto contra ele (a mesma régua da página-mãe)
const barras = computed(() => {
  const r = resultado.value
  const cabe = price.value > 0 && r.fairPrice > 0
  // as duas barras na mesma escala, a do maior dos dois valores (como na página-mãe)
  const maior = Math.max(price.value, r.fairPrice, 0.01)
  const largura = (v: number) => `${Math.max(2, Math.min(100, (v / maior) * 100)).toFixed(1)}%`
  return [
    { rotulo: 'Preço atual', valor: brl(price.value), largura: cabe ? largura(price.value) : '100%', tom: 'preco' as const },
    { rotulo: 'Preço teto', valor: brl(r.fairPrice), largura: cabe ? largura(r.fairPrice) : null },
  ]
})

// A frase é a do PR 162, via linhaDiferencaPrecoTeto: diferença percentual
// com sinal, sem "acima" / "abaixo" / "perto". O selo volta a mostrar "Diferença".
const posicao = computed(() => {
  const texto = linhaDiferencaPrecoTeto(price.value, resultado.value.fairPrice)
  if (!texto) return null
  return { rotulo: 'Diferença', tom: 'neutro' as const, texto }
})

const valoresDeExemplo = computed(() => slug === 'bazin' && Math.abs(price.value - 28) < 0.001 && Math.abs(dividend.value - 1.8) < 0.001)

/** Os outros métodos, pra cross-link (é o que faz o cluster existir como cluster). */
const outros = PRECO_TETO_METODO_SLUGS.filter((s) => s !== slug).map((s) => PRECO_TETO_METODOS[s]!)

usePageSeo({
  title: m.metaTitle,
  description: m.metaDescription,
  path: `/calculadora/preco-teto/${slug}`,
  breadcrumbs: [
    { name: 'Home', path: '/' },
    { name: 'Calculadoras', path: '/calculadoras' },
    { name: 'Preço Teto', path: '/calculadora/preco-teto' },
    { name: m.h1, path: `/calculadora/preco-teto/${slug}` },
  ],
  structuredData: [
    {
      '@type': 'WebApplication',
      name: m.metaTitle,
      url: `${origin}/calculadora/preco-teto/${slug}`,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      dateModified: lastUpdatedISO,
      description: m.metaDescription,
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
    },
  ],
})
</script>

<template>
  <div class="ptm">
    <!-- Answer-first: a resposta ANTES da ferramenta. É o bloco desenhado pra
         featured snippet e pra citação por LLM, e é o que a mãe não tem por
         método. -->
    <!-- Site novo (07/12/2026, ZPrecoTeto): o topo azul. A volta, o H1, a
         resposta e a fórmula de sempre (o mesmo texto, a mesma ordem); o número
         gigante é o preço teto da conta de baixo (a mesma conta, um <p>), com a
         régua "Hoje · Teto". O cartão da conta sobe sobre a borda do azul. -->
    <NuAzul :rotulo="m.h1" :encaixe="false" class="ptm__azul">
      <template #linha-topo>
        <NuxtLink to="/calculadora/preco-teto" class="ptm__back">← Calculadora de preço teto</NuxtLink>
      </template>
      <template v-if="perfil === 'visitante'" #acoes>
        <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
        <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
      </template>
      <template #numero>
        <div class="ptm__cabeca">
          <h1 class="ptm__h1 nu-t4-in">{{ m.h1 }}</h1>
          <p class="ptm__lead nu-t4-in">{{ m.answerFirst }}</p>
        </div>
        <NuAzulNumero
          v-if="resultado.fairPrice > 0" class="ptm__numero" moeda="R$" :valor="brl(resultado.fairPrice).replace(/^R\$\s*/, '')"
          :rotulo="`Preço teto: ${brl(resultado.fairPrice)}`"
        />
      </template>
      <template #lado>
        <div class="ptm__formula">{{ m.formula }}</div>
      </template>
      <CalcReguaTeto v-if="resultado.fairPrice > 0" :preco="price" :teto="resultado.fairPrice" />
    </NuAzul>

    <CalcConta section-id="calcular" class="ptm__conta">
      <template #title>Calcular</template>
      <template #frase>
        <CalcFrase>
          A ação custa <CalcFraseCampo v-model="price" livre :casas="2" rotulo="Preço atual (R$)" :min="0" :max="150" :passo="0.5" :texto="brl(price)" prefixo="R$" /><template v-if="usa('lpa')">{{ liga('lpa') }}lucra <CalcFraseCampo v-model="lpa" livre :casas="2" rotulo="LPA, lucro por ação (R$)" :min="0" :max="20" :passo="0.1" :texto="brl(lpa)" prefixo="R$" /> por ação (LPA)</template><template v-if="usa('vpa')">{{ liga('vpa') }}tem <CalcFraseCampo v-model="vpa" livre :casas="2" rotulo="VPA, valor patrimonial (R$)" :min="0" :max="60" :passo="0.5" :texto="brl(vpa)" prefixo="R$" /> de valor patrimonial (VPA)</template><template v-if="usa('dividend')">{{ liga('dividend') }}pagou <CalcFraseCampo v-model="dividend" livre :casas="2" rotulo="Dividendo 12 meses (R$/ação)" :min="0" :max="10" :passo="0.1" :texto="brl(dividend)" prefixo="R$" /> de dividendo por ação em 12 meses</template><template v-if="usa('sectorPL')">{{ liga('sectorPL') }}o P/L médio do setor é <CalcFraseCampo v-model="sectorPL" livre :casas="2" rotulo="P/L médio do setor" :min="0" :max="30" :passo="0.5" :texto="num(sectorPL)" /></template><template v-if="usa('growth')">{{ liga('growth') }}o dividendo cresce <CalcFraseCampo v-model="growth" livre :casas="2" rotulo="Crescimento do dividendo (% a.a.)" :min="-10" :max="20" :passo="0.5" :texto="`${num(growth)}%`" sufixo="% a.a." /> ao ano</template>.
        </CalcFrase>
        <!-- os rótulos de sempre, no HTML do servidor -->
        <CalcPremissas class="ptm__dados" nome="Os dados desta conta">
          <template #resumo>
            <span v-if="usa('price')" class="ptm__dado">Preço atual (R$) <b>{{ brl(price) }}</b></span>
            <span v-if="usa('lpa')" class="ptm__dado">LPA, lucro por ação (R$) <b>{{ brl(lpa) }}</b></span>
            <span v-if="usa('vpa')" class="ptm__dado">VPA, valor patrimonial (R$) <b>{{ brl(vpa) }}</b></span>
            <span v-if="usa('dividend')" class="ptm__dado">Dividendo 12 meses (R$/ação) <b>{{ brl(dividend) }}</b></span>
            <span v-if="usa('sectorPL')" class="ptm__dado">P/L médio do setor <b>{{ num(sectorPL) }}</b></span>
            <span v-if="usa('growth')" class="ptm__dado">Crescimento do dividendo (% a.a.) <b>{{ num(growth) }}%</b></span>
          </template>
        </CalcPremissas>
        <p v-if="valoresDeExemplo" class="ptm__valores-exemplo">Valores de exemplo</p>
      </template>
      <template #resultado>
        <CalcNumero
          legenda="Preço teto" :valor="brl(resultado.fairPrice)"
          :selo="posicao?.rotulo" :tom="posicao ? tomDoSelo[posicao.tom] : 'azul'" :explica="posicao?.texto"
        />
      </template>
      <template #grafico>
        <CalcBarras :itens="barras" />
      </template>
      <template #depois>
        <p v-if="m.nota" class="ptm__nota">{{ m.nota }}</p>
        <p class="ptm__cross">
          Quer os quatro métodos lado a lado, com consenso e busca por ticker?
          <NuxtLink to="/calculadora/preco-teto">Use a calculadora completa</NuxtLink>.
          O passo a passo das cinco fórmulas está no
          <NuxtLink to="/guias/como-calcular-preco-teto">guia de como calcular preço teto</NuxtLink>.
        </p>
      </template>
    </CalcConta>

    <!-- a conversa logo abaixo da conta (site novo) -->
    <div class="ptm__conversa">
      <p class="ptm__conversa-titulo">Ficou com dúvida sobre o teto? Pergunte.</p>
      <NuConversa
        :largura="820" :contexto="{ rotulo: 'Esta conta', icone: 'calculadoras' }"
        :exemplos="[`Como funciona a conta do ${m.h1.split(':')[0]}?`]" :sugestoes="false"
      />
    </div>

    <div id="depois-da-calculadora">
    <section class="ptm__body">
      <article v-for="s in m.sections" :id="s.id" :key="s.h2" class="ptm__block">
        <h2 class="ptm__h2">{{ s.h2 }}</h2>
        <p v-if="s.formula" class="ptm__formula">{{ m.formula }}</p>
        <p v-for="(p, i) in s.body" :key="i" class="ptm__p">{{ p }}</p>
      </article>

      <div class="ptm__exemplo">
        <p v-if="m.exemplo.hipotetico" class="ptm__selo">Exemplo hipotético</p>
        <h2 class="ptm__h2">{{ m.exemplo.titulo }}</h2>
        <ul class="ptm__exemplo-list">
          <li v-for="(l, i) in m.exemplo.linhas" :key="i">{{ l }}</li>
        </ul>
      </div>
    </section>

    <section class="ptm__faq">
      <h2 class="ptm__h2">Perguntas frequentes</h2>
      <NuFaqAccordion :items="m.faq" surface="white" />
    </section>

    <section v-if="m.relacionados?.length" class="ptm__links">
      <h2 class="ptm__h2">Páginas relacionadas</h2>
      <div class="ptm__outros-grid">
        <NuxtLink v-for="l in m.relacionados" :key="l.to" :to="l.to" class="ptm__card">
          <span class="ptm__card-title">{{ l.titulo }}</span>
          <span class="ptm__card-texto">{{ l.texto }}</span>
        </NuxtLink>
      </div>
    </section>
    </div>

    <section class="ptm__outros" :class="{ 'ptm__outros--pagina': m.relacionados?.length }">
      <h2 class="ptm__h2">Os outros métodos</h2>
      <div class="ptm__outros-grid">
        <NuxtLink v-for="o in outros" :key="o.slug" :to="`/calculadora/preco-teto/${o.slug}`" class="ptm__card">
          <span class="ptm__card-title">{{ o.h1 }}</span>
          <span class="ptm__card-formula">{{ o.formula }}</span>
        </NuxtLink>
      </div>
      <p class="ptm__updated">Atualizado em {{ lastUpdatedText }}</p>
    </section>
  </div>
</template>

<style scoped>
/* Repasse da identidade (07/12/2026): as faixas bege de borda a borda saíram.
   Toda seção fica na régua da coluna, sem fundo, a 112px uma da outra; os
   textos e a ordem dos H2 são os de sempre. */
.ptm__body, .ptm__faq, .ptm__links, .ptm__outros { margin-top: var(--nu-respiro-secao); padding: 0 var(--nu-coluna); }
.ptm__outros { padding-bottom: 24px; }

/* ——— site novo (07/12/2026, ZPrecoTeto): o topo azul ——— */
section.ptm__azul.naz { padding-bottom: 136px; }
.ptm__back { display: inline-flex; align-items: center; min-height: 40px; color: var(--nu-azul-apoio); font-size: 14px; font-weight: var(--nu-w-texto); border-radius: 6px; }
.ptm__back:hover { color: var(--nu-white); }
.ptm__back:focus-visible { outline: 2px solid var(--nu-white); outline-offset: 2px; }
.ptm__h1 { margin: 22px 0 0; max-width: 640px; color: var(--nu-white); font-size: 18px; font-weight: var(--nu-w-medio); letter-spacing: -0.005em; line-height: 1.35; }
.ptm__lead { margin: 6px 0 20px; max-width: 640px; color: var(--nu-azul-apoio); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; animation-delay: .1s; }
.ptm__formula {
  display: inline-block; max-width: 420px; padding: 14px 20px; border-radius: var(--nu-r-tile);
  background: var(--nu-azul-botao); box-shadow: inset 0 0 0 1px var(--nu-azul-botao-fio);
  color: var(--nu-white); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); line-height: 1.45; overflow-wrap: break-word;
}
/* o cartão da conta sobe sobre a borda do azul */
section.ptm__conta.cco { position: relative; z-index: 2; margin-top: -96px; padding-top: 0; padding-inline: var(--nu-coluna); background: transparent; }
.ptm__conversa { padding: 0 var(--nu-coluna) 24px; margin-top: -24px; }
.ptm__conversa-titulo { margin: 0 0 18px; text-align: center; color: var(--nu-ink); font-size: 22px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; }
@media (max-width: 1023px) {
  section.ptm__azul.naz { padding-bottom: 72px; }
  .ptm__h1 { margin-top: 10px; font-size: 14px; }
  .ptm__lead { font-size: 13.5px; margin-bottom: 12px; }
  .ptm__formula { max-width: 100%; font-size: 14px; }
  section.ptm__conta.cco { margin-top: -56px; }
  .ptm__conversa-titulo { text-align: left; font-size: 20px; }
}
/* a fórmula no corpo: o painel creme do canvas */
.ptm__body .ptm__formula { display: block; max-width: 68ch; margin-top: 18px; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); color: var(--nu-ink); font-weight: var(--nu-w-medio); }
/* o título de seção do canvas: 30px, 500 */
.ptm__h2 {
  margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-secao);
  font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
/* a linha dos dados: cada dado é um bloco que não se parte */
.ptm__dados { margin-top: 16px; }
.ptm__valores-exemplo {
  margin: 10px 0 0; color: var(--nu-gray); font-size: var(--nu-fs-xs);
  font-weight: var(--nu-w-medio); line-height: 1.4;
}
.ptm__dado { display: inline-block; white-space: nowrap; }
.ptm__dado b { color: var(--nu-ink); font-weight: var(--nu-w-forte); font-variant-numeric: tabular-nums; }
.ptm__dado:not(:last-child)::after { content: '·'; margin: 0 9px; color: var(--nu-gray); }
@media (max-width: 640px) {
  .ptm__dado { display: block; }
  .ptm__dado:not(:last-child)::after { content: none; }
}
.ptm__nota {
  margin: 0 auto 14px; max-width: 760px; color: var(--nu-ink);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5; text-align: center;
}
.ptm__cross { margin: 0 auto; max-width: 760px; color: var(--nu-gray); font-size: 14.5px; font-weight: 500; line-height: 1.5; text-align: center; }
.ptm__cross a { color: var(--nu-blue-text); font-weight: var(--nu-w-forte); }

.ptm__block { max-width: 68ch; }
.ptm__block + .ptm__block { margin-top: clamp(38px, 4.5vw, 60px); }
.ptm__p { color: var(--nu-gray); font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.65; margin: 16px 0 0; }
.ptm__exemplo { max-width: 68ch; margin-top: clamp(44px, 5vw, 68px); }
/* o selo pequeno do canvas (pílula de 26px, sem caixa alta) */
.ptm__selo {
  display: inline-flex; align-items: center; height: 26px; margin: 0 0 12px; padding: 0 11px;
  border-radius: var(--nu-r-pill); background: var(--nu-blue-soft); color: var(--nu-blue-text);
  font-size: 13px; font-weight: var(--nu-w-medio); line-height: 1;
}
/* o exemplo no cartão branco */
.ptm__exemplo-list {
  margin: 20px 0 0; padding: 24px 28px; list-style: none;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
  display: flex; flex-direction: column; gap: 11px;
}
.ptm__exemplo-list li {
  color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: 500;
  font-variant-numeric: tabular-nums; overflow-wrap: break-word;
}
.ptm__faq .ptm__h2 { margin-bottom: var(--nu-respiro-titulo); }
.ptm__outros-grid {
  display: grid; grid-template-columns: repeat(auto-fill, minmax(min(240px, 100%), 1fr));
  gap: 12px; margin-top: var(--nu-respiro-titulo);
}
/* o cartão branco pequeno do canvas (raio 16) */
.ptm__card {
  display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 18px 20px;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-p); box-shadow: var(--nu-cartao-sombra);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-saida);
}
.ptm__card:hover { transform: translateY(-1px); box-shadow: 0 0 0 1px rgba(17, 24, 39, .08), 0 16px 36px -18px rgba(12, 21, 36, .26); }
.ptm__card:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.ptm__card-title { color: var(--nu-ink); font-size: 16px; font-weight: var(--nu-w-medio); line-height: 1.3; overflow-wrap: break-word; }
.ptm__card-formula, .ptm__card-texto { color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: 500; line-height: 1.45; overflow-wrap: break-word; }
.ptm__updated { margin: clamp(36px, 4vw, 56px) 0 0; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: 500; opacity: .8; }
</style>
