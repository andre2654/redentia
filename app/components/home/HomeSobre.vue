<script setup lang="ts">
// O texto do Início aberto, embaixo dos cartões (ZHomeVisitante, n_c_ZHomeVisitante,
// 07/12/2026): quem busca a marca (quase todo clique do Google na home) lê aqui
// o que a Aportou é e faz, quanto custa e se é segura. Três blocos, cada um
// aberto por um fio:
//  - "O que é a Aportou": o H1 da página, em texto, com a marca, e os três
//    pontos (carteira inteira, Open Finance, IA que responde);
//  - "Ferramentas para estudar antes de investir": os links das páginas que
//    trazem gente (preço teto, calculadoras, dividendos, rankings, guias) e o
//    preço teto das ações mais buscadas;
//  - "Perguntas sobre a Aportou": as perguntas da home (MERCADO_FAQS). O JSON-LD
//    FAQPage delas sai uma vez só, no HomeContent (useFaqSchema), para todo perfil.
// O que a home de antes dizia e o esboço não mostra (o "como funciona", o que a
// Aportou não é, a bolsa do dia, os rankings, as ferramentas abertas) segue na
// página, numa sanfona fechada embaixo (regra do dono: o texto que o Google lê
// não some).
import { agendaDoMes } from '~/utils/inicio'
import { spISODate } from '~/utils/format'

const PONTOS = [
  { t: 'Carteira inteira', d: 'Cada papel de cada banco, numa tela só, sem planilha.', i: ['M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h11', 'M16 13h.01'] },
  { t: 'Open Finance', d: 'Só leitura, regulado pelo Banco Central. A Aportou nunca move o seu dinheiro.', i: ['M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z', 'M9 12l2 2 4-4'] },
  { t: 'IA que responde', d: 'Sobre o mercado e os seus números, aqui ou no WhatsApp.', i: ['M5 5h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-8l-5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'] },
]

const GRUPOS = [
  { t: 'Preço teto', href: '/calculadora/preco-teto', i: ['M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M8.5 7h7', 'M8.5 11.5h.01', 'M12 11.5h.01', 'M15.5 11.5h.01', 'M8.5 15h.01', 'M12 15h.01', 'M15.5 15h.01'], links: [
    { t: 'Calculadora de preço teto', href: '/calculadora/preco-teto' },
    { t: 'Método de Bazin', href: '/calculadora/preco-teto/bazin' },
    { t: 'Método de Graham', href: '/calculadora/preco-teto/graham' },
    { t: 'Preço teto de FIIs', href: '/calculadora/preco-teto/fii' },
  ] },
  { t: 'Calculadoras', href: '/calculadoras', i: ['M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3z', 'M4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7', 'M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5'], links: [
    { t: 'Juros compostos', href: '/calculadora/juros-compostos' },
    { t: 'Simulador de ações e dividendos', href: '/calculadora/acoes' },
    { t: 'Dividend yield', href: '/calculadora/dividend-yield' },
    { t: 'Imposto de renda', href: '/calculadora/imposto-renda' },
  ] },
  { t: 'Dividendos', href: '/dividendos/agenda', i: ['M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 10h16', 'M8 3v4', 'M16 3v4'], links: [
    agendaDoMes(spISODate()),
    { t: 'Ações que pagam dividendos', href: '/acoes-que-pagam-dividendos' },
    { t: 'Fundos imobiliários', href: '/fiis' },
    { t: 'Data com e data ex', href: '/guias/data-com-e-data-ex' },
  ] },
  { t: 'Rankings', href: '/rankings', i: ['M5 20V11', 'M12 20V4', 'M19 20v-6'], links: [
    { t: 'Maiores dividend yields', href: '/ranking/maiores-dividend-yield' },
    { t: 'Lista de Graham', href: '/ranking/mais-baratas-graham' },
    { t: 'Small caps', href: '/rankings/small-caps' },
    { t: 'Rankings de FIIs', href: '/rankings/fiis' },
  ] },
  { t: 'Guias', href: '/guias', i: ['M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z', 'M4 20.5A2.5 2.5 0 0 0 6.5 23H20'], links: [
    { t: 'Como analisar uma ação', href: '/guias/como-analisar-uma-acao' },
    { t: 'Como investir em ETF', href: '/guias/como-investir-em-etf' },
    { t: 'Imposto sobre dividendos', href: '/guias/imposto-sobre-dividendos' },
    { t: 'Todos os guias', href: '/guias' },
  ] },
]

const MAIS_BUSCADAS = [
  { ticker: 'PETR4', nome: 'Petrobras' },
  { ticker: 'VALE3', nome: 'Vale' },
  { ticker: 'ITUB4', nome: 'Itaú' },
  { ticker: 'BBDC4', nome: 'Bradesco' },
  { ticker: 'WEGE3', nome: 'WEG' },
  { ticker: 'TAEE11', nome: 'Taesa' },
]
</script>

<template>
  <div class="hso">
    <!-- O que é a Aportou: o H1 de produção, idêntico (o Google lê esta frase no / desde 2026).
         Identidade nova (07/12/2026): eram dois títulos grandes empilhados (o H1 e a frase da
         marca em 20px/600). Agora há um título só, na escala de seção do canvas (30px/500), e a
         frase da marca vira a primeira linha do texto (17px, um tom acima do cinza), colada ao parágrafo. -->
    <section class="hso__bloco" aria-labelledby="hso-h1">
      <div class="hso__oque">
        <div class="hso__oque-texto">
          <p class="hso__rotulo">O que é a {{ MARCA.nome }}</p>
          <h1 id="hso-h1" class="hso__h1">Simulamos a sua carteira em 2.000 cenários para ver se ela é boa.</h1>
          <p class="hso__apoio">{{ MARCA.nome }}: a sua carteira de todos os bancos, vigiada todo dia</p>
          <p class="hso__dek">A {{ MARCA.nome }} junta as suas contas pelo Open Finance, acompanha a carteira e avisa quando algo pede atenção. O mercado do dia, as calculadoras, os rankings e a agenda de proventos são grátis e não pedem conta.</p>
          <p class="hso__nota">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            <span>Não é corretora nem consultoria. Não diz compre nem venda: mostra o dado e explica.</span>
          </p>
        </div>
        <ul class="hso__pontos">
          <li v-for="p in PONTOS" :key="p.t" class="hso__ponto">
            <span class="hso__icone" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in p.i" :key="d" :d="d" /></svg></span>
            <div>
              <h3 class="hso__ponto-t">{{ p.t }}</h3>
              <p class="hso__ponto-d">{{ p.d }}</p>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <!-- Ferramentas grátis -->
    <section class="hso__bloco" aria-labelledby="hso-ferr">
      <p class="hso__rotulo">Grátis, sem conta</p>
      <h2 id="hso-ferr" class="hso__h2">Ferramentas para estudar antes de investir</h2>
      <div class="hso__grupos">
        <nav v-for="g in GRUPOS" :key="g.t" class="hso__grupo" :aria-label="g.t">
          <NuxtLink :to="g.href" class="hso__grupo-t">
            <span class="hso__icone hso__icone--p" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in g.i" :key="d" :d="d" /></svg></span>{{ g.t }}
          </NuxtLink>
          <ul class="hso__links">
            <li v-for="l in g.links" :key="l.href"><NuxtLink :to="l.href" class="hso__link">{{ l.t }}</NuxtLink></li>
          </ul>
        </nav>
      </div>
      <h3 class="hso__h3">Preço teto das ações mais buscadas</h3>
      <ul class="hso__chips">
        <li v-for="a in MAIS_BUSCADAS" :key="a.ticker">
          <NuxtLink :to="`/calculadora/preco-teto/${a.ticker}`" class="hso__chip" :aria-label="`Preço teto de ${a.ticker}, ${a.nome}`">
            <NuAssetLogo :ticker="a.ticker" :letter="a.ticker.charAt(0)" tile-bg="var(--nu-band)" tile-fg="var(--nu-ink)" :size="30" :radius="8" decorativo />
            <span class="hso__chip-t"><b>{{ a.ticker }}</b><span>{{ a.nome }}</span></span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <!-- Perguntas -->
    <section id="faq" class="hso__bloco" aria-labelledby="hso-faq">
      <div class="hso__faq">
        <div>
          <p class="hso__rotulo">Perguntas</p>
          <h2 id="hso-faq" class="hso__h2">Perguntas sobre a {{ MARCA.nome }}</h2>
          <p class="hso__faq-dek">Preço, segurança dos dados e o que a {{ MARCA.nome }} faz e não faz.</p>
        </div>
        <div class="hso__perguntas">
          <details v-for="(f, i) in MERCADO_FAQS" :key="f.q" class="hso__pergunta" :open="i === 0">
            <summary>
              <h3>{{ f.q }}</h3>
              <span class="hso__seta" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6" /></svg></span>
            </summary>
            <p>{{ f.a }}</p>
          </details>
        </div>
      </div>
    </section>

    <!-- o que a home de antes dizia e o esboço não mostra: fechado, mas no HTML -->
    <details class="hso__mais">
      <summary>
        <span>Mais sobre a {{ MARCA.nome }} e o mercado de hoje</span>
        <span class="hso__seta" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6" /></svg></span>
      </summary>
      <div class="hso__mais-corpo">
        <div class="hso__antes">
          <p class="hso__dek">Você conecta o banco uma vez. A IA testa a carteira nos próximos cinco anos, vigia todo dia e só chama quando algo pede você.</p>
        </div>
        <slot />
      </div>
    </details>
  </div>
</template>

<style scoped>
.hso { display: flex; flex-direction: column; gap: 80px; margin-top: 80px; }
.hso__bloco { border-top: 1px solid var(--nu-cream-3); padding-top: 40px; }
.hso__rotulo { margin: 0 0 12px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-gray); }
.hso__oque { display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 80px; align-items: start; }
.hso__h1 { margin: 0; font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; color: var(--nu-ink); }
/* a frase da marca: a primeira linha do texto, não um segundo título */
.hso__apoio { margin: 18px 0 0; max-width: 560px; font-size: 17px; font-weight: var(--nu-w-texto); line-height: 1.62; color: var(--nu-gray-2); }
.hso__apoio + .hso__dek { margin-top: 2px; }
.hso__h2 { margin: 0; font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance; color: var(--nu-ink); }
.hso__h3 { margin: 36px 0 14px; font-size: 16px; font-weight: var(--nu-w-medio); }
.hso__dek { margin: 18px 0 0; max-width: 560px; font-size: 17px; line-height: 1.62; color: var(--nu-gray); text-wrap: pretty; }
.hso__nota { margin: 22px 0 0; max-width: 560px; font-size: 15px; line-height: 1.55; color: var(--nu-gray); display: flex; gap: 10px; align-items: flex-start; }
.hso__nota svg { color: var(--nu-green-text); flex: none; margin-top: 2px; }
.hso__pontos { list-style: none; margin: 2px 0 0; padding: 0; display: flex; flex-direction: column; }
.hso__ponto { display: flex; align-items: flex-start; gap: 16px; padding: 18px 0; }
.hso__ponto + .hso__ponto { border-top: 1px solid var(--nu-cream-2); }
.hso__icone { width: 40px; height: 40px; flex: none; border-radius: 12px; background: var(--nu-band); color: var(--nu-ink); display: flex; align-items: center; justify-content: center; }
.hso__icone--p { width: 30px; height: 30px; border-radius: 9px; }
.hso__ponto-t { margin: 1px 0 3px; font-size: 16.5px; font-weight: var(--nu-w-medio); }
.hso__ponto-d { margin: 0; font-size: 15px; line-height: 1.5; color: var(--nu-gray); }

.hso__grupos { margin-top: 30px; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px; }
.hso__grupo { display: flex; flex-direction: column; }
.hso__grupo-t { display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 16px; font-weight: var(--nu-w-medio); color: var(--nu-ink); border-radius: 8px; align-self: flex-start; }
.hso__grupo-t:hover { text-decoration: underline; text-underline-offset: 3px; }
.hso__links { list-style: none; margin: 8px 0 0; padding: 0; }
.hso__link { display: block; padding: 7px 0; font-size: 15px; line-height: 1.35; color: var(--nu-gray); border-radius: 6px; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.hso__link:hover { color: var(--nu-ink); text-decoration: underline; text-underline-offset: 3px; }
.hso__chips { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
.hso__chip {
  display: flex; align-items: center; gap: 10px; height: 52px; box-sizing: border-box; padding: 0 14px 0 10px; border-radius: 16px;
  background: var(--nu-white); box-shadow: var(--nu-cartao-sombra); color: var(--nu-ink);
  transition: transform var(--nu-dur-media) var(--nu-ease-saida);
}
.hso__chip:hover { transform: translateY(-2px); }
.hso__chip:active { transform: scale(.98); }
.hso__chip-t { display: flex; flex-direction: column; line-height: 1.2; min-width: 0; }
.hso__chip-t b { font-size: 14.5px; font-weight: var(--nu-w-medio); }
.hso__chip-t span { font-size: 13px; color: var(--nu-gray); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.hso__faq { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 80px; align-items: start; }
.hso__faq-dek { margin: 14px 0 0; max-width: 320px; font-size: 16px; line-height: 1.62; color: var(--nu-gray); }
.hso__perguntas { border-bottom: 1px solid var(--nu-cream-3); }
.hso__pergunta { border-top: 1px solid var(--nu-cream-3); }
.hso__pergunta summary, .hso__mais summary {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 58px; cursor: pointer; list-style: none;
  font-size: 16.5px; font-weight: var(--nu-w-medio); line-height: 1.35; border-radius: 8px;
}
.hso__pergunta summary::-webkit-details-marker, .hso__mais summary::-webkit-details-marker { display: none; }
.hso__pergunta summary h3 { margin: 0; font: inherit; }
.hso__pergunta summary:hover h3 { text-decoration: underline; text-underline-offset: 3px; }
.hso__pergunta p { margin: 0 0 22px; max-width: 640px; font-size: 15.5px; line-height: 1.6; color: var(--nu-gray); }
.hso__seta {
  width: 30px; height: 30px; flex: none; border-radius: var(--nu-r-pill); background: var(--nu-band); color: var(--nu-ink);
  display: flex; align-items: center; justify-content: center; transition: transform var(--nu-dur-media) var(--nu-ease-saida), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
details[open] > summary .hso__seta { transform: rotate(180deg); }
summary:hover .hso__seta { background: var(--nu-cream-2); }

.hso__mais { border-top: 1px solid var(--nu-cream-3); border-bottom: 1px solid var(--nu-cream-3); }
.hso__mais summary { color: var(--nu-gray); }
.hso__mais summary:hover { color: var(--nu-ink); }
/* as seções de antes usam a margem da coluna (--nu-coluna) por dentro; aqui elas já estão na coluna,
   então a margem vira um respiro curto, e cada seção vira um bloco de cantos redondos */
.hso__mais-corpo { --nu-coluna: clamp(16px, 3vw, 32px); display: flex; flex-direction: column; gap: 12px; padding-bottom: 24px; }
.hso__mais-corpo > :deep(section) { border-radius: var(--nu-r-cartao-m); overflow: hidden; }
.hso__antes { padding: 8px 0 12px; }

.hso a:focus-visible, .hso summary:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }

@media (max-width: 1023px) {
  .hso { gap: 56px; margin-top: 56px; }
  .hso__bloco { padding-top: 28px; }
  .hso__oque, .hso__faq { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .hso__apoio { font-size: 16px; }
  .hso__dek { font-size: 16px; }
  .hso__grupos { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .hso__links { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 16px; margin-top: 4px; }
  .hso__chips { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .hso__pergunta summary { font-size: 15.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .hso__chip, .hso__chip:hover { transform: none; }
}
</style>
