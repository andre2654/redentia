<script setup lang="ts">
// A sanfona dos textos longos das calculadoras (site novo, 07/12/2026). O
// esboço da preço teto mostra só a conta, a tabela, o método e as perguntas;
// o resto do texto que o Google lê continua na página, fechado aqui. É um
// <details> de verdade: o título (o mesmo H2 de antes, na mesma ordem) fica no
// <summary> e o corpo sai inteiro no HTML do servidor, só fechado.
withDefaults(defineProps<{
  /** a tag do título: h2 (padrão) ou h3, a mesma da seção de antes */
  tag?: 'h2' | 'h3'
  id?: string
}>(), { tag: 'h2', id: undefined })
</script>

<template>
  <details :id="id" class="csf">
    <summary class="csf__cab">
      <component :is="tag" class="csf__titulo"><slot name="titulo" /></component>
      <span class="csf__mais" aria-hidden="true" />
    </summary>
    <div class="csf__corpo"><slot /></div>
  </details>
</template>

<style scoped>
.csf { border-bottom: 1px solid var(--nu-cream-line); }
.csf__cab {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  min-height: 64px; padding: 14px 0; cursor: pointer; list-style: none;
  border-radius: 8px; -webkit-tap-highlight-color: transparent;
}
.csf__cab::-webkit-details-marker { display: none; }
.csf__cab:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 4px; }
.csf__titulo {
  margin: 0; color: var(--nu-ink); font-size: 19px; font-weight: var(--nu-w-medio);
  letter-spacing: -0.01em; line-height: 1.3;
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.csf__cab:hover .csf__titulo { color: var(--nu-blue-text); }
/* o "+" num círculo, que vira "−" aberto (o mesmo das perguntas) */
.csf__mais {
  position: relative; flex: none; width: 32px; height: 32px; border-radius: 50%;
  background: var(--nu-band); color: var(--nu-gray);
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.csf__mais::before, .csf__mais::after {
  content: ''; position: absolute; left: 50%; top: 50%; width: 12px; height: 1.75px; margin: -0.875px 0 0 -6px;
  border-radius: 2px; background: currentColor; transition: transform var(--nu-dur-lenta) var(--nu-ease-troca);
}
.csf__mais::after { transform: rotate(90deg); }
.csf[open] > .csf__cab .csf__mais::after { transform: rotate(0deg); }
.csf__cab:hover .csf__mais { background: var(--nu-cream-2); color: var(--nu-ink); }
.csf__corpo { padding: 4px 0 32px; }
.csf[open] > .csf__corpo { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
@media (max-width: 640px) {
  .csf__titulo { font-size: 17px; }
}
</style>
