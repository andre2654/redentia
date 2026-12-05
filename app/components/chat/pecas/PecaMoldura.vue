<script setup lang="ts">
// A moldura comum das peças da conversa (05/12/2026): o cartão no papel de cor
// do brief (5.4), o título em cima, o corpo da peça e o selo de fonte no pé.
// Papéis: dado em branco sobre o creme do painel; gráfico e cenário em carvão;
// retrospectiva em cobalto cheio; meta em sálvia. É aqui que mora o
// role="group" com o aria-label que cada peça escreve com os números dela.
withDefaults(defineProps<{
  tom?: 'branco' | 'carvao' | 'cobalto' | 'salvia'
  titulo: string
  /** o nome acessível da peça, com os números ("Sua carteira: R$ 184.320, +0,80% hoje") */
  rotulo: string
  /** de onde e de quando é o dado ("B3 · 05/12 14h32") */
  fonte?: string
}>(), { tom: 'branco', fonte: undefined })
</script>

<template>
  <section class="pcm" :class="`pcm--${tom}`" role="group" :aria-label="rotulo">
    <div class="pcm__fundo" aria-hidden="true"><slot name="fundo" /></div>
    <h3 class="pcm__titulo">{{ titulo }}</h3>
    <div class="pcm__corpo"><slot /></div>
    <p v-if="fonte" class="pcm__fonte"><span class="pcm__fonte-chip">{{ fonte }}</span></p>
  </section>
</template>

<style scoped>
.pcm {
  position: relative; isolation: isolate; overflow: hidden;
  min-width: 0; padding: 16px 16px 14px; border-radius: var(--nu-r-panel);
  font-variant-numeric: tabular-nums;
  animation: nu-subir var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
.pcm--branco { background: var(--nu-white); box-shadow: var(--nu-shadow-branco); color: var(--nu-ink); }
.pcm--carvao { background: var(--nu-navy); box-shadow: var(--nu-shadow-escuro); color: var(--nu-cream-text); }
.pcm--cobalto { background: var(--nu-blue); box-shadow: var(--nu-shadow-card); color: var(--nu-white); }
.pcm--salvia { background: var(--nu-sage); box-shadow: var(--nu-shadow-quente); color: var(--nu-ink); }

.pcm__fundo { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.pcm__fundo:empty { display: none; }

.pcm__titulo {
  margin: 0 0 12px; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.35; letter-spacing: var(--nu-ls-texto);
  color: var(--nu-gray); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pcm--carvao .pcm__titulo { color: var(--nu-on-dark-2); }
.pcm--cobalto .pcm__titulo { color: var(--nu-blue-on-blue); }
.pcm--salvia .pcm__titulo { color: var(--nu-ink); }
.pcm__corpo { min-width: 0; }

/* o selo de fonte: discreto, no pé (o "B3 · cotação de 10/11" do quadro Assistente-IA) */
.pcm__fonte { margin: 12px 0 0; display: flex; }
.pcm__fonte-chip {
  max-width: 100%; padding: 3px 9px; border-radius: var(--nu-r-pill);
  box-shadow: inset 0 0 0 1px var(--nu-line-2); color: var(--nu-gray);
  font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); line-height: 1.5;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.pcm--carvao .pcm__fonte-chip { box-shadow: inset 0 0 0 1px var(--nu-dark-chip-line); color: var(--nu-on-dark-2); }
.pcm--cobalto .pcm__fonte-chip { box-shadow: inset 0 0 0 1px var(--nu-white-35); color: var(--nu-blue-on-blue); }
.pcm--salvia .pcm__fonte-chip { box-shadow: inset 0 0 0 1px var(--nu-sage-line); color: var(--nu-ink); }
</style>
