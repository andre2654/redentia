<script setup lang="ts">
// A FAQ visível e o JSON-LD compartilham a mesma fonte.
import { PRECO_MENSAL, DIAS_GRATIS } from '~/utils/assinatura'
import { DESTINO_CONECTAR } from '~/content/home/exemplo'

const PASSOS = [
  { t: 'Escolha o que quer ver', d: 'Três perguntas e uma conta grátis.' },
  { t: 'Ative a assinatura', d: `Com cartão, ${DIAS_GRATIS} dias grátis na primeira assinatura. Depois, ${PRECO_MENSAL}/mês.` },
  { t: 'Conecte seus bancos', d: 'Autorize a leitura pelo Open Finance.' },
]
const FERRAMENTAS = [
  { t: 'Preço teto', d: 'Quanto pagar por uma ação, por cinco métodos', href: '/calculadora/preco-teto' },
  { t: 'Calculadoras', d: 'Juros compostos, dividendos, aposentadoria e IR', href: '/calculadoras' },
  { t: 'Rankings', d: 'A B3 em fila: dividendos, preço, lucro e momento', href: '/rankings' },
  { t: 'Tesouro Direto', d: 'Todos os títulos, com a taxa de hoje', href: '/tesouro' },
  { t: 'Teses', d: 'As ideias de investimento que a IA revisa todo dia', href: '/teses' },
  { t: 'Notícias', d: 'O que mexe com o mercado, com a leitura da IA', href: '/noticias' },
  { t: 'Guias', d: 'Do primeiro investimento ao imposto de renda', href: '/guias' },
  { t: 'Glossário', d: 'O mercado sem jargão', href: '/glossario' },
]
// as mais procuradas: os mesmos destinos que a home antiga do visitante ligava pelos rankings e pelos atalhos
const PROCURADAS = [
  { t: 'Juros compostos', href: '/calculadora/juros-compostos' },
  { t: 'Simulador de ações', href: '/calculadora/acoes' },
  { t: 'Maiores dividend yields', href: '/ranking/maiores-dividend-yield' },
  { t: 'Maiores empresas da bolsa', href: '/ranking/maiores-valor-mercado' },
  { t: 'Lista de Graham', href: '/ranking/mais-baratas-graham' },
  { t: 'Aportou Score', href: '/ranking/redentia-score' },
]
</script>

<template>
  <div>
    <section class="hn-col hn-secao hn-depois" aria-labelledby="hfi-passos">
      <div class="hn-cabeca">
        <h2 id="hfi-passos" class="hn-se hn-h2">Como começar</h2>
      </div>
      <ol v-revelar="{ alvo: 'filhos' }" class="hfi__tres hfi__passos">
        <li v-for="(x, i) in PASSOS" :key="x.t"><span class="hn-se hfi__n" aria-hidden="true">{{ i + 1 }}</span><h3>{{ x.t }}</h3><p>{{ x.d }}</p></li>
      </ol>
      <NuxtLink class="hn-bt hn-bt--tinta hfi__chamada" :to="DESTINO_CONECTAR">Começar agora <HomeNovaSeta /></NuxtLink>
    </section>

    <section id="faq" class="hn-col hn-secao hn-depois hfi__duas" aria-labelledby="hfi-faq">
      <h2 id="hfi-faq" class="hn-se hn-h2 hn-h2--menor">Dúvidas frequentes</h2>
      <NuFaqAccordion :items="MERCADO_FAQS" variant="compact" :default-open="-1" />
    </section>

    <section id="ferramentas" class="hn-col hn-secao hn-depois hfi__duas" aria-labelledby="hfi-fer">
      <div>
        <h2 id="hfi-fer" class="hn-se hn-h2 hn-h2--menor">Ferramentas gratuitas</h2>
        <p class="hfi__sem-conta">Sem cadastro.</p>
      </div>
      <nav class="hfi__lista" aria-label="Ferramentas abertas">
        <NuxtLink v-for="x in FERRAMENTAS" :key="x.href" :to="x.href" class="hfi__linha">
          <span class="hfi__linha-nome">{{ x.t }}</span>
          <span class="hfi__linha-desc">{{ x.d }}</span>
          <span class="hfi__linha-seta"><HomeNovaSeta /></span>
        </NuxtLink>
        <details class="hfi__procuradas">
          <summary>Mais procuradas</summary>
          <NuxtLink v-for="x in PROCURADAS" :key="x.href" :to="x.href">{{ x.t }}</NuxtLink>
        </details>
      </nav>
    </section>

    <NuFecho class="hn-secao" titulo="Sua carteira no WhatsApp">
      <NuxtLink :to="DESTINO_CONECTAR">Conectar minha carteira <HomeNovaSeta /></NuxtLink>
    </NuFecho>
  </div>
</template>

<style scoped>
.hfi__tres { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; padding: 0; list-style: none; }
.hfi__tres p { color: var(--nu-hn-cinza); font-size: 15px; line-height: 1.5; }
.hfi__passos { gap: 32px; }
.hfi__passos li { display: flex; flex-direction: column; gap: 10px; padding-top: 20px; border-top: 1px solid var(--nu-hn-fio-2); }
.hfi__passos h3 { font-size: 20px; font-weight: 500; }
.hfi__passos p { max-width: 340px; }
.hfi__n { color: var(--nu-hn-azul); font-size: 48px; }
.hfi__chamada { margin-top: 28px; }

.hfi__duas { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 32px; align-items: start; scroll-margin-top: 96px; }
.hfi__sem-conta { margin-top: 12px; color: var(--nu-hn-cinza); font-size: 15px; }
.hfi__lista { border-top: 1px solid var(--nu-hn-fio); }
.hfi__linha { display: flex; align-items: center; gap: 16px; padding: 18px 4px; border-bottom: 1px solid var(--nu-hn-fio); color: inherit; text-decoration: none; transition: padding .25s var(--nu-ease-saida), background .25s; }
.hfi__linha-nome { flex: 0 0 34%; font-size: 16px; font-weight: 500; }
.hfi__linha-desc { flex: 1; color: var(--nu-hn-cinza); font-size: 14px; }
.hfi__linha-seta { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 28px; height: 28px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--nu-hn-fio-2); transition: background .25s, color .25s; }
.hfi__procuradas summary { display: flex; align-items: center; justify-content: space-between; min-height: 52px; cursor: pointer; font-size: 15px; }
.hfi__procuradas summary::-webkit-details-marker { display: none; }
.hfi__procuradas summary::after { content: "+"; padding-inline: 8px; font-size: 20px; }
.hfi__procuradas[open] summary::after { content: "−"; }
.hfi__procuradas { padding: 0 4px; color: var(--nu-hn-cinza); font-size: 14px; line-height: 1.7; }
.hfi__procuradas a { display: inline-flex; align-items: center; min-height: 44px; margin-right: 16px; color: var(--nu-hn-tinta); text-decoration: underline; text-decoration-color: var(--nu-hn-fio-2); text-underline-offset: .2em; }
.hfi__procuradas a:hover { text-decoration-color: var(--nu-hn-azul); }
.hfi__linha:focus-visible { outline: 2px solid var(--nu-hn-azul); outline-offset: 2px; }

@media (hover: hover) and (pointer: fine) {
  .hfi__linha:hover { padding-left: 12px; background: color-mix(in srgb, var(--nu-hn-azul) 4%, transparent); }
  .hfi__linha:hover .hfi__linha-seta { background: var(--nu-hn-tinta); color: var(--nu-hn-branco); }
}
@media (max-width: 900px) {
  .hfi__tres, .hfi__duas { grid-template-columns: minmax(0, 1fr); }
  .hfi__passos { gap: 16px; }
  .hfi__passos li { display: grid; grid-template-columns: 36px 1fr; gap: 4px 8px; padding-top: 16px; }
  .hfi__n { grid-row: span 2; font-size: 36px; }
  .hfi__passos h3 { font-size: 18px; }
  .hfi__duas { gap: 20px; }
  .hfi__lista { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 16px; }
  .hfi__linha { padding: 12px 0; gap: 4px; }
  .hfi__linha-nome { flex: 1; font-size: 15px; }
  .hfi__procuradas { grid-column: 1 / -1; padding-inline: 0; }
  .hfi__linha-desc { display: none; }
}
</style>
