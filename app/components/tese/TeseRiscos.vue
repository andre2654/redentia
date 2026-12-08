<script setup lang="ts">
// "O que pode dar errado" (11/11/2026, docs/aportou/tese.md): a seção sálvia
// dos riscos. Com relatório, os riscos dele (`report.risks`) em lista
// numerada, um por linha. Sem relatório (ou para o visitante, que não recebe o
// relatório: a regra de 14/07/2026), o veredito de risco da tese. Ao lado, o
// que a Aportou acompanha (`monitoring`: o rótulo e o texto vêm da API) e o
// botão de acompanhar. Sem risco para mostrar, a página não monta a seção.
//
// O veredito de risco do visitante segue atrás do cadastro, como antes:
// embaçado, fora da leitura de tela, com o texto no HTML.
//
// Robustez (11/11/2026): entra ao rolar (v-revelar: o título, os riscos em
// cascata, o cartão do que a Aportou acompanha); o texto dos riscos em 500
// (o tamanho faz a hierarquia; o negrito fica para o trecho marcado).
import type { TeseMonitoringVM, TeseVerdictVM } from '~/types/tese'

const props = defineProps<{
  /** os riscos do relatório, em HTML já escapado; [] quando não há (ou é visitante) */
  risksHtml: string[]
  /** o veredito de `kind: 'risco'` (usado quando não há a lista do relatório) */
  risco: TeseVerdictVM | null
  monitoring: TeseMonitoringVM | null
  trancado: boolean
  following: boolean
  pending: boolean
}>()
const emit = defineEmits<{ acompanhar: [] }>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()

const idx = (i: number) => String(i + 1).padStart(2, '0')
const daLista = computed(() => props.risksHtml.length > 0)
</script>

<template>
  <section id="riscos" class="trs">
    <div v-revelar class="trs__esq">
      <p class="nu-secao__rotulo">Riscos</p>
      <h2 class="nu-secao__titulo trs__h2">O que pode dar errado.</h2>
    </div>

    <div class="trs__dir">
      <ol v-if="daLista" v-revelar="{ alvo: 'filhos' }" class="trs__lista nu-cartao-b">
        <li
          v-for="(b, i) in risksHtml" :key="i"
          v-contexto-chat="{ id: `tese-risco:${sobre}:${i}`, tipo: 'tese', rotulo: rotuloCurto(`Risco ${i + 1} · ${sobre}`) }"
          class="trs__risco"
        >
          <span class="trs__n" aria-hidden="true">{{ idx(i) }}</span>
          <!-- eslint-disable-next-line vue/no-v-html — HTML escapado no composable -->
          <span class="trs__t" v-html="b" />
        </li>
      </ol>
      <div v-else-if="risco" v-revelar class="trs__central nu-cartao-b">
        <p class="trs__central-topo">
          <NuSelo tom="ambar">Risco central</NuSelo>
          <svg v-if="trancado" class="trs__cadeado" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Abre com a conta grátis" role="img"><rect x="4.5" y="10.5" width="15" height="10" rx="2.6" /><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9" /></svg>
        </p>
        <div :class="{ 'trs__trancado': trancado }" :aria-hidden="trancado || undefined">
          <h3 v-if="risco.title" class="trs__central-t">{{ risco.title }}</h3>
          <p class="trs__central-p">{{ risco.body }}</p>
        </div>
      </div>
    </div>

    <aside v-revelar class="trs__vigia nu-painel">
      <template v-if="monitoring">
        <h3 class="trs__vigia-r"><MarcaCorte :largura="20" />{{ monitoring.eyebrow || 'O que a Aportou acompanha' }}</h3>
        <p class="trs__vigia-p">{{ monitoring.body }}</p>
      </template>
      <p class="trs__vigia-m"><i class="trs__ponto" aria-hidden="true" />Monitorado na revalidação diária</p>
      <NuBotaoSeta
        :variante="following ? 'contorno' : 'carvao'" tamanho="m" :aria-pressed="following" :aria-busy="pending || undefined"
        class="trs__botao" @click="emit('acompanhar')"
      >{{ following ? 'Acompanhando' : (monitoring?.ctaLabel || 'Acompanhar esta tese') }}</NuBotaoSeta>
    </aside>
  </section>
</template>

<style scoped>
/* repasse (07/12/2026): a faixa sálvia saiu. Os riscos num cartão branco e o
   que a Aportou acompanha no painel creme, ao lado do título de seção */
.trs {
  background: var(--nu-page); color: var(--nu-ink); scroll-margin-top: 24px;
  padding: var(--nu-respiro-secao) var(--nu-coluna) 0;
  /* no celular: o título, os riscos e, por último, o que a Aportou acompanha */
  display: grid; grid-template-columns: minmax(0, 1fr); grid-template-areas: "cab" "dir" "vigia"; gap: var(--nu-respiro-titulo) clamp(40px, 5vw, 72px);
}
.trs__esq { grid-area: cab; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.trs__dir { grid-area: dir; min-width: 0; }

/* a lista numerada: um risco por linha, sobre um fio */
.trs__lista { list-style: none; margin: 0; padding: 4px clamp(20px, 2.4vw, 32px); }
.trs__risco { display: flex; align-items: baseline; gap: clamp(16px, 2vw, 24px); padding: 20px 0; border-top: 1px solid var(--nu-cartao-fio); }
.trs__risco:first-child { border-top: 0; }
.trs__n { flex: none; min-width: 1.6em; color: var(--nu-blue-text); font-size: 20px; font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1; font-variant-numeric: tabular-nums; }
.trs__t { color: var(--nu-gray-3); font-size: 16px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.55; text-wrap: pretty; }
.trs__t :deep(.tse-hi) { font-weight: var(--nu-w-forte); }

/* sem a lista do relatório: o veredito de risco */
.trs__central { padding: clamp(24px, 2.4vw, 32px); }
.trs__central-topo { display: flex; align-items: center; gap: 12px; margin: 0; }
.trs__cadeado { flex: none; }
.trs__central-t { margin: 16px 0 0; font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.trs__central-p { margin: 8px 0 0; max-width: 60ch; color: var(--nu-gray); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.trs__trancado { filter: blur(7px); opacity: .55; pointer-events: none; user-select: none; }

/* o que a Aportou acompanha: o cartão creme */
.trs__vigia {
  grid-area: vigia; align-self: start; min-width: 0; padding: 24px;
}
.trs__vigia-r { display: flex; align-items: center; gap: 10px; margin: 0; font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.trs__vigia-p { margin: 8px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; text-wrap: pretty; }
.trs__vigia-m { display: flex; align-items: center; gap: 8px; margin: 16px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); }
.trs__vigia > .trs__vigia-m:first-child { margin-top: 0; }
.trs__ponto { width: 8px; height: 8px; border-radius: 50%; background: var(--nu-green); }
.trs__botao { margin-top: 24px; }

/* no computador: o título e o cartão à esquerda, os riscos à direita */
@media (min-width: 1000px) {
  .trs { grid-template-columns: minmax(0, .72fr) minmax(0, 1fr); grid-template-areas: "cab dir" "vigia dir"; grid-template-rows: auto 1fr; align-items: start; }
}
</style>
