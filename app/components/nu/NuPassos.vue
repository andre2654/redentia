<script setup lang="ts">
/**
 * NuPassos: os passos numerados (segunda passada, 08/12/2026), no desenho da
 * linha do tempo do canvas (AssinaturaCobranca): um ponto de 28 com o número,
 * o trilho de 2px no fio do painel, o título 17/600 e o texto 15 cinza. O
 * passo `ativo` é cobalto com o halo; os outros, o anel creme. Substitui o
 * NuStepsTimeline (trilho azul de 3px e "01" de 20px), as bolinhas do MCP, os
 * círculos do "Como funciona" e as contas numeradas do relatório da tese.
 *
 *   <NuPassos :passos="[{ titulo: 'Conecte o banco', texto: 'Pelo Open Finance…' }, …]" />
 *   <NuPassos :passos="passos" :ativo="1" direcao="horizontal" tag="h3" />
 *
 * Props
 *   passos    { titulo?, texto? }[] (texto pode ser só o título, ou só o texto)
 *   ativo     o índice aceso (cobalto com halo); sem ele, todos no anel creme com o número
 *   direcao   vertical (padrão) · horizontal (no computador; empilha no celular)
 *   tag       a tag do título de cada passo: span (padrão) · h3 · h4
 *   html      o texto vem com <strong> (conteúdo local confiável, como o NuStepsTimeline)
 * Slot `passo` ({ passo, i }) troca o miolo de cada passo. É uma <ol>: o leitor de tela conta.
 */
withDefaults(defineProps<{
  passos: { titulo?: string; texto?: string }[]
  ativo?: number
  direcao?: 'vertical' | 'horizontal'
  tag?: 'span' | 'h3' | 'h4'
  html?: boolean
}>(), { ativo: -1, direcao: 'vertical', tag: 'span', html: false })
</script>

<template>
  <ol class="nps" :class="`nps--${direcao}`">
    <li v-for="(p, i) in passos" :key="i" class="nps__passo" :class="{ 'nps__passo--ativo': i === ativo, 'nps__passo--feito': ativo >= 0 && i < ativo }">
      <span class="nps__ponto" aria-hidden="true">{{ i + 1 }}</span>
      <div class="nps__miolo">
        <slot name="passo" :passo="p" :i="i">
          <component :is="tag" v-if="p.titulo" class="nps__titulo">{{ p.titulo }}</component>
          <p v-if="p.texto && html" class="nps__texto" v-html="p.texto" />
          <p v-else-if="p.texto" class="nps__texto">{{ p.texto }}</p>
        </slot>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.nps { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; font-variant-numeric: tabular-nums; }
.nps__passo { position: relative; display: flex; gap: 16px; padding-bottom: 28px; }
.nps__passo:last-child { padding-bottom: 0; }
/* o trilho que liga um ponto ao próximo */
.nps__passo:not(:last-child)::before { content: ''; position: absolute; left: 13px; top: 34px; bottom: 6px; width: 2px; border-radius: 1px; background: var(--nu-painel-fio); }
.nps__ponto {
  flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%;
  background: var(--nu-white); box-shadow: inset 0 0 0 2px var(--nu-botao-contorno);
  color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); line-height: 1;
}
.nps__passo--ativo .nps__ponto { background: var(--nu-tempo-ponto); color: var(--nu-white); box-shadow: 0 0 0 4px var(--nu-tempo-halo); }
.nps__passo--feito .nps__ponto { background: var(--nu-painel); color: var(--nu-ink); }
.nps__miolo { min-width: 0; padding-top: 3px; display: flex; flex-direction: column; gap: 4px; }
.nps__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; line-height: 1.35; }
.nps__texto { margin: 0; max-width: 60ch; color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.55; }
.nps__texto :deep(strong) { color: var(--nu-ink); }
@media (min-width: 761px) {
  .nps--horizontal { flex-direction: row; gap: 24px; }
  .nps--horizontal .nps__passo { flex: 1 1 0; flex-direction: column; gap: 14px; padding-bottom: 0; }
  .nps--horizontal .nps__passo:not(:last-child)::before { left: 38px; right: -18px; top: 13px; bottom: auto; width: auto; height: 2px; }
  .nps--horizontal .nps__miolo { padding-top: 0; }
}
</style>
