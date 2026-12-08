<script setup lang="ts">
/**
 * Exemplo vivo de preço teto dentro de um guia.
 *
 * Usa a MESMA carga SSR de /calculadora/preco-teto/{TICKER} (usePrecoTetoTicker
 * opcional). Os passos já vêm escritos por montarPassos, então a conta daqui
 * não tem fórmula própria. Se o dado falhar, o bloco inteiro some: o exemplo
 * ilustrativo do guia continua no HTML.
 */
const props = defineProps<{ ticker: string }>()

const data = await usePrecoTetoTickerOpcional(props.ticker.toUpperCase())
const view = computed(() => data.value)
</script>

<template>
  <!-- segunda passada (08/12/2026): a cabeça no padrão do cartão de tabela
       (título 17/600 e o apoio cinza numa linha), cada conta como uma linha
       "método | as contas" com o fio entre elas, as notas no pé do cartão.
       Textos, títulos (h3, h4) e links iguais. -->
  <div v-if="view" class="gpt nu-cartao-b">
    <div class="gpt__cabeca">
      <h3 class="gpt__h3">{{ view.ticker }}<template v-if="view.nome">, {{ view.nome }}</template></h3>
      <p class="gpt__apoio">
        <span class="gpt__kicker">Números publicados, não exemplo ilustrativo</span>
        <span v-if="view.dataTexto" class="gpt__asof"> · Pregão de {{ view.dataTexto }}</span>
      </p>
    </div>
    <p class="gpt__lead">{{ view.resposta }}</p>
    <ol class="gpt__steps">
      <li v-for="passo in view.passos" :key="passo.titulo" class="gpt__passo">
        <h4 class="gpt__h4">{{ passo.titulo }}</h4>
        <div class="gpt__contas">
          <p v-for="(linha, i) in passo.linhas" :key="i">{{ linha }}</p>
        </div>
      </li>
    </ol>
    <div class="gpt__pe">
      <p v-if="view.bazin > 0" class="gpt__note">
        O projetivo não entra nessa conta. A fórmula é (dividendo × (1 + crescimento)) ÷ 0,06.
        Com o dividendo de {{ view.ticker }} e crescimento zero, o teto é o mesmo do Bazin.
        Qualquer crescimento diferente de zero é premissa de quem calcula, não um dado publicado nesta página.
      </p>
      <p class="gpt__note">
        Não é recomendação de compra ou venda. A conta descreve a régua. Não diz o que fazer com {{ view.ticker }}.
      </p>
      <p class="gpt__links">
        <NuLinkSeta :to="`/calculadora/preco-teto/${view.ticker}`">Preço teto de {{ view.ticker }}</NuLinkSeta>
        <NuLinkSeta to="/calculadora/preco-teto">Calculadora</NuLinkSeta>
        <NuLinkSeta to="/calculadora/preco-teto/bazin">Bazin</NuLinkSeta>
        <NuLinkSeta to="/calculadora/preco-teto/graham">Graham</NuLinkSeta>
      </p>
    </div>
  </div>
</template>

<style scoped>
/* o cartão branco da base; a cabeça como a do NuTabelaCartao; as contas em
   linhas de duas colunas (o método à esquerda, as contas à direita) */
.gpt { padding: 0; overflow: hidden; }
.gpt__cabeca { padding: 24px 28px 0; }
.gpt .gpt__h3 { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.gpt__apoio { margin: 4px 0 0; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; font-variant-numeric: tabular-nums; }
.gpt .gpt__lead { margin: 16px 0 0; padding: 0 28px; color: var(--nu-gray-3); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.6; font-variant-numeric: tabular-nums; }
.gpt .gpt__steps { margin: 20px 0 0; padding: 0; list-style: none; border-top: 1px solid var(--nu-cartao-fio); }
.gpt__passo { display: grid; grid-template-columns: 160px minmax(0, 1fr); gap: 4px 24px; margin: 0; padding: 16px 28px; }
.gpt__passo + .gpt__passo { border-top: 1px solid var(--nu-cartao-fio); }
.gpt .gpt__h4 { margin: 0; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); line-height: 1.5; }
.gpt__contas { display: flex; flex-direction: column; gap: 4px; }
.gpt .gpt__contas p { margin: 0; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; font-variant-numeric: tabular-nums; }
.gpt__pe { padding: 16px 28px 24px; background: var(--nu-tabela-cabeca); border-top: 1px solid var(--nu-cartao-fio); }
.gpt .gpt__note { margin: 0; color: var(--nu-gray); font-size: var(--nu-fs-legenda); font-weight: var(--nu-w-texto); line-height: 1.55; }
.gpt .gpt__note + .gpt__note { margin-top: 8px; }
.gpt .gpt__links { display: flex; flex-wrap: wrap; gap: 4px 24px; margin: 16px 0 0; font-size: 15px; }
@media (max-width: 640px) {
  .gpt__cabeca { padding: 20px 20px 0; }
  .gpt .gpt__lead { padding: 0 20px; }
  .gpt__passo { grid-template-columns: 1fr; padding: 14px 20px; }
  .gpt__pe { padding: 14px 20px 20px; }
}
</style>
