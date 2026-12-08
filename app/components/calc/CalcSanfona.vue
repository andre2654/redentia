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
      <NuMais class="csf__mais" />
    </summary>
    <div class="csf__corpo"><slot /></div>
  </details>
</template>

<style scoped>
/* segunda passada (08/12/2026): a linha da sanfona é a do cartão das perguntas
   (pergunta 18/600, linha de 64, o "+" do NuMais, fio de dentro do cartão). As
   listas longas moram num cartão branco: a página que agrupa as sanfonas põe a
   classe global .csf-lista no invólucro (.cpa-sanfonas). */
.csf { border-bottom: 1px solid var(--nu-cartao-fio); }
.csf__cab {
  display: flex; align-items: center; justify-content: space-between; gap: 16px;
  min-height: 68px; padding: 14px 0; cursor: pointer; list-style: none;
  border-radius: 6px; -webkit-tap-highlight-color: transparent;
}
.csf__cab::-webkit-details-marker { display: none; }
.csf__cab:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 4px; }
.csf__titulo {
  margin: 0; color: var(--nu-ink); font-size: 18px; font-weight: var(--nu-w-medio);
  letter-spacing: -0.01em; line-height: 1.3;
  transition: color var(--nu-dur-media) var(--nu-ease-cor);
}
.csf__cab:hover .csf__titulo { color: var(--nu-blue-text); }
.csf__corpo { padding: 4px 0 32px; }
.csf[open] > .csf__corpo { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
@media (max-width: 640px) {
  .csf__titulo { font-size: 17px; }
}
</style>

<style>
/* o cartão das listas de sanfonas (o mesmo das perguntas: branco, raio 24, 4×28) */
.cpa-sanfonas.csf-lista, .csf-lista {
  margin-top: var(--nu-respiro-secao); padding: 4px 28px; border-top: 0;
  background: var(--nu-white); border-radius: var(--nu-r-cartao-g); box-shadow: var(--nu-cartao-sombra);
}
.csf-lista .csf:last-child { border-bottom: 0; }
/* nada de cartão dentro do cartão: a tabela e a fórmula abertas na sanfona
   perdem a sombra e ficam com o fio do painel (raio 16) */
.csf-lista .csf__corpo .nu-cartao-b { border-radius: var(--nu-r-cartao-p); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); }
.csf-lista .csf__corpo .cfc { border-radius: var(--nu-r-cartao-p); background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio); }
@media (max-width: 1023px) {
  .cpa-sanfonas.csf-lista, .csf-lista { margin-top: var(--nu-respiro-secao); padding: 0 20px; }
}
</style>
