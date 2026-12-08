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
// Segunda passada (08/12/2026): um cartão branco só. À esquerda o que a Aportou
// vigia (sem a bandeirinha e sem o ponto), à direita os riscos, com um fio entre
// os dois; o "Acompanhar" fica só no topo da página (um botão carvão por tela).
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
}>()
// o sujeito do chip do chat (proverSobreDoContexto na página)
const sobre = useSobreDoContexto()

const idx = (i: number) => String(i + 1).padStart(2, '0')
const daLista = computed(() => props.risksHtml.length > 0)
</script>

<template>
  <section id="riscos" class="trs">
    <div v-revelar class="trs__cab">
      <p class="nu-secao__rotulo">Riscos</p>
      <h2 class="nu-secao__titulo trs__h2">O que pode dar errado.</h2>
    </div>

    <div v-revelar class="trs__cartao nu-cartao-b">
      <aside class="trs__vigia">
        <template v-if="monitoring">
          <h3 class="trs__vigia-r">{{ monitoring.eyebrow || 'O que a Aportou acompanha' }}</h3>
          <p class="trs__vigia-p">{{ monitoring.body }}</p>
        </template>
        <p class="trs__vigia-m">Monitorado na revalidação diária</p>
      </aside>

      <div class="trs__dir">
        <ol v-if="daLista" class="trs__lista">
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
        <div v-else-if="risco" class="trs__central">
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
    </div>
  </section>
</template>

<style scoped>
/* segunda passada (08/12/2026): o título de seção em cima e um cartão branco só,
   o que a Aportou vigia à esquerda e os riscos à direita, separados por um fio */
.trs {
  background: var(--nu-page); color: var(--nu-ink); scroll-margin-top: 24px;
  padding: var(--nu-respiro-secao) var(--nu-coluna) 0;
}
.trs__cab { display: flex; flex-direction: column; gap: 8px; margin-bottom: var(--nu-respiro-titulo); }
.trs__cartao {
  display: grid; grid-template-columns: minmax(0, 1fr); overflow: hidden;
}
.trs__vigia, .trs__dir { min-width: 0; padding: clamp(24px, 2.4vw, 32px); }
.trs__dir { border-top: 1px solid var(--nu-cartao-fio); }

.trs__vigia-r { margin: 0; font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.trs__vigia-p { margin: 8px 0 0; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; text-wrap: pretty; }
.trs__vigia-m { margin: 16px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.trs__vigia > .trs__vigia-m:first-child { margin-top: 0; }

/* a lista numerada: um risco por linha, sobre um fio */
.trs__lista { list-style: none; margin: -20px 0; padding: 0; }
.trs__risco { display: flex; align-items: baseline; gap: clamp(16px, 2vw, 24px); padding: 20px 0; border-top: 1px solid var(--nu-cartao-fio); }
.trs__risco:first-child { border-top: 0; }
.trs__n { flex: none; min-width: 1.6em; color: var(--nu-blue-text); font-size: 17px; font-weight: var(--nu-w-medio); line-height: 1; font-variant-numeric: tabular-nums; }
.trs__t { color: var(--nu-gray-3); font-size: 16px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.55; text-wrap: pretty; }
.trs__t :deep(.tse-hi) { font-weight: var(--nu-w-forte); }

/* sem a lista do relatório: o veredito de risco */
.trs__central-topo { display: flex; align-items: center; gap: 12px; margin: 0; }
.trs__cadeado { flex: none; color: var(--nu-gray-3); }
.trs__central-t { margin: 16px 0 0; font-size: var(--nu-fs-bloco); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.3; }
.trs__central-p { margin: 8px 0 0; max-width: 60ch; color: var(--nu-gray); font-size: 16px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.trs__trancado { filter: blur(7px); opacity: .55; pointer-events: none; user-select: none; }

/* no computador: as duas metades lado a lado, o fio em pé */
@media (min-width: 1000px) {
  .trs__cartao { grid-template-columns: minmax(0, .72fr) minmax(0, 1fr); }
  .trs__dir { border-top: 0; border-left: 1px solid var(--nu-cartao-fio); }
}
</style>
