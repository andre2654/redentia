<script setup lang="ts">
// /planilha/preco-teto — download estático. Fórmulas e um exemplo hipotético.
// Sem ticker, sem cadastro e sem envio do que a pessoa digitar na planilha.
import {
  FONTE_BAZIN,
  FONTE_GRAHAM,
  PLANILHA_CSV_PATH,
  PLANILHA_PRECO_TETO_ATUALIZADO,
  PLANILHA_PRECO_TETO_DESCRIPTION,
  PLANILHA_PRECO_TETO_FAQ,
  PLANILHA_PRECO_TETO_H1,
  PLANILHA_PRECO_TETO_PATH,
  PLANILHA_PRECO_TETO_TITLE,
  PLANILHA_XLSX_PATH,
} from '~/content/seo/planilha-preco-teto'
import { YIELD_EXEMPLO_PERCENTUAL, dataCurtaPt, precoTetoBazin, precoTetoGraham, precoTetoProjetivo } from '~/utils/preco-teto-fii'

const trilha = [
  { name: 'Início', path: '/' },
  { name: 'Calculadoras', path: '/calculadoras' },
  { name: 'Planilha de preço-teto', path: PLANILHA_PRECO_TETO_PATH },
]

const vejaTambem = [
  { href: '/calculadora/preco-teto', label: 'Calculadora de preço teto' },
  { href: '/calculadora/preco-teto/fii', label: 'Preço-teto de FII' },
  { href: '/calculadora/preco-teto/bazin', label: 'Preço teto de Bazin' },
  { href: '/calculadora/preco-teto/graham', label: 'Fórmula de Graham' },
  { href: '/calculadora/preco-teto/projetivo', label: 'Preço teto projetivo' },
  { href: '/glossario/preco-teto-bazin', label: 'Verbete de Bazin' },
  { href: '/glossario/graham', label: 'Verbete de Graham' },
]

usePageSeo({
  title: PLANILHA_PRECO_TETO_TITLE,
  description: PLANILHA_PRECO_TETO_DESCRIPTION,
  path: PLANILHA_PRECO_TETO_PATH,
  dateModified: PLANILHA_PRECO_TETO_ATUALIZADO,
  breadcrumbs: trilha,
})

const dinheiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const exemploBazin = precoTetoBazin(1.2, YIELD_EXEMPLO_PERCENTUAL)
const exemploGraham = precoTetoGraham(3.5, 18)
const exemploProjetivo = precoTetoProjetivo(3.3, YIELD_EXEMPLO_PERCENTUAL)

// ——— site novo (07/12/2026, ZPrecoTeto/C5Calc) ———
// A página não tem conta própria: o "resultado" é o arquivo. No azul, no lugar
// do número, os dois downloads; o cartão encaixado traz o "Baixar a planilha"
// de sempre; a conversa logo abaixo. As fórmulas ficam em sanfonas fechadas.
definePageMeta({ azul: true })
const contextoDoAzul = contextoDaConta('planilha-preco-teto', 'Planilha de preço-teto', PLANILHA_PRECO_TETO_PATH, [
  'Planilha de preço-teto da Aportou, em CSV e .xlsx, com três contas: Bazin (rendimentos de 12 meses ÷ yield desejado), Graham (raiz de 22,5 × LPA × VPA) e projetivo (DPA projetado ÷ yield desejado).',
])
const sugestoesDoAzul = [
  { texto: 'Qual a diferença entre Bazin e Graham?' },
  { texto: 'Como preencher o DPA projetado?' },
]
</script>

<template>
  <div class="ppt">
    <!-- ============ O arquivo no azul, o "Baixar a planilha" no cartão encaixado e a conversa (CalcPaginaAzul) ============ -->
    <CalcPaginaAzul
      section-id="baixar" :trilha="trilha" :numero="null"
      pergunta="Como uso a planilha de preço-teto?" :contexto="contextoDoAzul" :sugestoes="sugestoesDoAzul"
    >
      <template #h1>{{ PLANILHA_PRECO_TETO_H1 }}</template>
      <template #apoio>Planilha · Três contas de preço-teto, em CSV e em .xlsx, para preencher com as suas premissas. O arquivo não traz ticker.</template>
      <template #numero-vazio>
        <div class="ppt__azul-baixar">
          <a class="naz-botao naz-botao--branco ppt__azul-botao" :href="PLANILHA_XLSX_PATH" download>Baixar .xlsx</a>
          <a class="naz-botao ppt__azul-botao" :href="PLANILHA_CSV_PATH" download>Baixar .csv</a>
        </div>
      </template>
      <template #lado>
        <div class="ppt__atalhos">
          <NuLinkSeta to="/calculadora/preco-teto" tom="claro">Calculadora de preço teto</NuLinkSeta>
          <NuLinkSeta to="/calculadora/preco-teto/fii" tom="claro">Preço-teto de FII</NuLinkSeta>
          <NuLinkSeta to="/glossario/preco-teto-bazin" tom="claro">Verbete de Bazin</NuLinkSeta>
        </div>
      </template>

      <template #frase>
        <h2 class="ppt__h2">Baixar a planilha.</h2>
        <p class="ppt__dek">
          O download é o arquivo estático publicado com esta página. Não há cadastro. A Aportou não recebe os números que você digitar na planilha.
        </p>
        <div class="ppt__baixar">
          <a class="ppt__arquivo" :href="PLANILHA_XLSX_PATH" download>
            <span class="ppt__arquivo-nome">preco-teto.xlsx</span>
            <span class="ppt__arquivo-nota">Fórmulas ativas. Células de entrada vazias e uma coluna de exemplo hipotético.</span>
            <span class="ppt__arquivo-baixar nu-botao nu-botao--p nu-botao--contorno" aria-hidden="true">Baixar</span>
          </a>
          <a class="ppt__arquivo" :href="PLANILHA_CSV_PATH" download>
            <span class="ppt__arquivo-nome">preco-teto.csv</span>
            <span class="ppt__arquivo-nota">A mesma tabela. Se o Excel em português não calcular o CSV, use o .xlsx.</span>
            <span class="ppt__arquivo-baixar nu-botao nu-botao--p nu-botao--contorno" aria-hidden="true">Baixar</span>
          </a>
        </div>
        <div class="ppt__prosa">
          <p>
            As duas colunas de número se chamam Você preenche e Exemplo hipotético. A primeira começa vazia. A segunda traz R$ 1,20, 6% (0,06), LPA de R$ 3,50 e VPA de R$ 18,00, rotulados como exemplo. Não são rendimentos, lucro nem cotação de nenhum ativo.
          </p>
          <p>Texto desta página: {{ dataCurtaPt(PLANILHA_PRECO_TETO_ATUALIZADO) }}.</p>
        </div>
      </template>
    </CalcPaginaAzul>

    <div class="cpa-corpo">
      <div class="cpa-sanfonas csf-lista">
    <CalcBand sanfona title="Bazin.">
          <CalcFormulaCard
            tone="white"
            :terms="[
              { sym: 'Rendimentos', desc: 'Rendimentos dos últimos 12 meses por ação ou por cota. Em FII, a amortização fica de fora, como em /dividendos.' },
              { sym: 'Yield', desc: 'Yield desejado, em decimal. Parâmetro seu. O 6% do exemplo não é recomendação.' },
            ]"
          >
            preço-teto = rendimentos de 12 meses ÷ yield desejado
          </CalcFormulaCard>
          <div class="ppt__prosa">
            <p>
              A célula de preço-teto divide a célula de rendimentos pela célula de yield.
              Exemplo hipotético: R$ 1,20 ÷ 0,06 = {{ exemploBazin != null ? dinheiro.format(exemploBazin) : '' }}.
              O 0,06 é o piso de {{ FONTE_BAZIN }}, usado só nessa coluna. A coluna que você preenche aceita outro yield.
            </p>
            <p>
              A conta interativa, com ticker opcional e a base de /fiis e /dividendos, está na
              <NuxtLink to="/calculadora/preco-teto/fii">calculadora de preço-teto de FII</NuxtLink>.
              O 6% fixo da régua clássica está na
              <NuxtLink to="/calculadora/preco-teto/bazin">página do método Bazin</NuxtLink>
              e no <NuxtLink to="/glossario/preco-teto-bazin">verbete de Bazin</NuxtLink>.
            </p>
            <p>O resultado é um parâmetro de estudo. Depende das premissas da linha. Não é recomendação.</p>
          </div>
        </CalcBand>

    <CalcBand sanfona title="Graham.">
          <CalcFormulaCard
            :terms="[
              { sym: 'LPA', desc: 'Lucro por ação. A fórmula não roda com lucro negativo.' },
              { sym: 'VPA', desc: 'Valor patrimonial por ação.' },
              { sym: '22,5', desc: '15 × 1,5. Limites de P/L e de P/VP do investidor defensivo no livro de Graham.' },
            ]"
          >
            preço-teto = √(22,5 × LPA × VPA)
          </CalcFormulaCard>
          <div class="ppt__prosa">
            <p>
              A célula tira a raiz de 22,5 vezes o LPA vezes o VPA.
              Exemplo hipotético, o mesmo da página da fórmula: LPA de R$ 3,50 e VPA de R$ 18,00 dão {{ exemploGraham != null ? dinheiro.format(exemploGraham) : '' }}.
              Fonte do 22,5: {{ FONTE_GRAHAM }}. Não é cotação de nenhum papel.
            </p>
            <p>
              O passo a passo está na <NuxtLink to="/calculadora/preco-teto/graham">página da fórmula de Graham</NuxtLink>
              e no <NuxtLink to="/glossario/graham">verbete de Graham</NuxtLink>.
              A <NuxtLink to="/calculadora/preco-teto">calculadora de preço teto</NuxtLink> mostra essa conta junto das outras, com os números que você informar.
            </p>
          </div>
        </CalcBand>

    <CalcBand sanfona title="Projetivo.">
          <CalcFormulaCard
            tone="white"
            :terms="[
              { sym: 'DPA', desc: 'Dividendo, ou rendimento, projetado para o próximo ciclo. É premissa de quem preenche, não um fato publicado.' },
              { sym: 'Yield', desc: 'Yield desejado, em decimal. Parâmetro seu, não é recomendação.' },
            ]"
          >
            preço-teto = DPA projetado ÷ yield desejado
          </CalcFormulaCard>
          <div class="ppt__prosa">
            <p>
              A célula divide o DPA projetado pelo yield desejado.
              Na <NuxtLink to="/calculadora/preco-teto/projetivo">calculadora do método projetivo</NuxtLink>,
              o DPA projetado entra como o dividendo dos últimos 12 meses multiplicado por (1 + crescimento). Com crescimento zero, a conta repete o Bazin.
            </p>
            <p>
              Exemplo hipotético dessa página: um DPA projetado de R$ 3,30 com yield de {{ YIELD_EXEMPLO_PERCENTUAL }}% dá {{ exemploProjetivo != null ? dinheiro.format(exemploProjetivo) : '' }}.
              O 3,30 não é provento de nenhum ativo. É o número redondo do exemplo já publicado na calculadora: R$ 3,00 vezes 1,10.
            </p>
            <p>Um erro na premissa de dividendo futuro muda o teto. É um cenário, não é recomendação e não é promessa de rendimento.</p>
          </div>
        </CalcBand>
      </div>

      <CalcPerguntas :items="PLANILHA_PRECO_TETO_FAQ">
        <template #titulo>Perguntas frequentes.</template>
      </CalcPerguntas>

      <NuVejaTambem :links="vejaTambem" class="cpa-fim" />
      <!-- o pé único (segunda passada, 08/12/2026): fio e a data da página -->
      <footer class="cpa-pe">
        <CalcMetaStrip :atualizado="PLANILHA_PRECO_TETO_ATUALIZADO" />
      </footer>
    </div>
  </div>
</template>

<style scoped>
/* ——— site novo (07/12/2026): o azul e o cartão encaixado ——— */
.ppt__h2 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.ppt__dek { margin: 8px 0 0; max-width: 720px; color: var(--nu-gray); font-size: 15px; line-height: 1.55; }
.ppt__azul-baixar { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
.ppt__azul-botao.naz-botao { height: 52px; padding: 0 24px; font-size: 16px; }
/* no cartão, os arquivos e o texto ficam na régua do cartão */
.ppt__baixar.ppt__baixar, .ppt__prosa.ppt__prosa { margin-left: 0; margin-right: 0; }

.ppt { background: var(--nu-page); overflow-wrap: anywhere; overflow-x: clip; max-width: 100%; min-width: 0; }
.ppt :deep(.cfc),
.ppt :deep(.cfc__formula),
.ppt :deep(.cfc__desc) { max-width: 100%; min-width: 0; overflow-wrap: anywhere; }
.ppt :deep(.nph__title),
.ppt :deep(.nph__sub) { overflow-wrap: anywhere; max-width: 100%; }
.ppt__atalhos { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px 28px; max-width: 720px; }
.ppt__atalhos :deep(.nls) { margin: 0; max-width: 100%; }
/* segunda passada (08/12/2026): os dois arquivos são duas linhas no painel, com o
   fio entre elas e o "Baixar" de contorno à direita (eram dois painéis com borda) */
.ppt__baixar {
  display: flex; flex-direction: column; max-width: 980px; margin: 24px 0 0; min-width: 0;
  padding: 4px 20px; border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
}
.ppt__arquivo {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'nome baixar' 'nota baixar';
  align-items: center; gap: 2px 20px; min-width: 0; padding: 16px 0; color: var(--nu-ink); text-decoration: none;
}
.ppt__arquivo + .ppt__arquivo { border-top: 1px solid var(--nu-painel-fio); }
.ppt__arquivo:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 8px; }
.ppt__arquivo-nome { grid-area: nome; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); overflow-wrap: anywhere; }
.ppt__arquivo-nota { grid-area: nota; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.45; overflow-wrap: anywhere; }
.ppt__arquivo-baixar { grid-area: baixar; pointer-events: none; }
@media (hover: hover) { .ppt__arquivo:hover .ppt__arquivo-baixar { background: var(--nu-row-hover); box-shadow: inset 0 0 0 1px var(--nu-botao-contorno-hover); } }
.ppt__prosa { margin-left: 0; margin-right: 0; }

.ppt { background: var(--nu-page); overflow-wrap: anywhere; overflow-x: clip; max-width: 100%; min-width: 0; }
.ppt :deep(.cfc),
.ppt :deep(.cfc__formula),
.ppt :deep(.cfc__desc) { max-width: 100%; min-width: 0; overflow-wrap: anywhere; }
.ppt :deep(.nph__title),
.ppt :deep(.nph__sub) { overflow-wrap: anywhere; max-width: 100%; }
.ppt__atalhos { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px 28px; max-width: 720px; }
.ppt__atalhos :deep(.nls) { margin: 0; max-width: 100%; }
.ppt__prosa {
  max-width: 72ch;
  margin: 20px 0 0;
  color: var(--nu-gray-3);
  font-size: var(--nu-fs-md);
  font-weight: var(--nu-w-texto);
  line-height: 1.55;
}
.ppt__prosa p { margin: 0 0 16px; }
.ppt__prosa p:last-child { margin-bottom: 0; }
.ppt__prosa a {
  color: var(--nu-blue-text);
  font-weight: var(--nu-w-forte);
  text-decoration: underline;
  text-underline-offset: 0.15em;
  overflow-wrap: anywhere;
}
.ppt__faq { max-width: 760px; margin: clamp(24px, 3vw, 32px) auto 0; min-width: 0; }

</style>
