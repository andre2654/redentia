<script setup lang="ts">
// /estudos: a lista dos estudos, do mais novo para o mais antigo. Cada linha
// diz o achado em uma frase, a fonte e a data do dado; no fim, como citar.
// Tudo sai de content/estudos/index.ts: estudo novo entra com uma linha lá.
// Abertura só de papel e tipografia; a linha é a da lista de ferramentas da
// home (HomeNovaFim), maior, porque aqui a frase é o conteúdo.
import { ESTUDOS, ESTUDOS_DESCRIPTION, ESTUDOS_PATH, ESTUDOS_TITLE, achadoNaTela, dataDoDado } from '~/content/estudos'

const origin = useSiteOrigin()

usePageSeo({
  title: ESTUDOS_TITLE,
  description: ESTUDOS_DESCRIPTION,
  path: ESTUDOS_PATH,
  structuredData: [{
    '@type': 'ItemList',
    name: ESTUDOS_TITLE,
    itemListElement: ESTUDOS.map((e, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: e.achado,
      url: `${origin}${e.path}`,
    })),
  }],
  breadcrumbs: [
    { name: 'Início', path: '/' },
    { name: 'Estudos', path: ESTUDOS_PATH },
  ],
})
</script>

<template>
  <div>
    <NuPageHero eyebrow="Dados públicos" subtitle="Feitos pela Aportou. Cada página mostra o número, a fonte e a conta.">
      <template #title>{{ ESTUDOS_TITLE }}</template>
    </NuPageHero>

    <ul class="esi__lista">
      <li v-for="e in ESTUDOS" :key="e.path">
        <NuxtLink :to="e.path" class="esi__linha">
          <h2 class="esi__achado">{{ achadoNaTela(e.achado) }}</h2>
          <p class="esi__fonte">
            <span>{{ e.fonte }}</span>
            <span>Dados até {{ dataDoDado(e.dadoAte) }}</span>
          </p>
          <span class="esi__seta" aria-hidden="true"><HomeNovaSeta /></span>
        </NuxtLink>
      </li>
    </ul>

    <CalcSplit tone="cream">
      <template #title>Como citar</template>
      <p class="esi__citar">
        Cite o estudo como levantamento da Aportou, com a fonte do dado e o link da página.
        Para falar sobre um número, escreva para <a :href="`mailto:${EMAIL_SUPORTE}`">{{ EMAIL_SUPORTE }}</a>.
      </p>
    </CalcSplit>
  </div>
</template>

<style scoped>
.esi__lista { list-style: none; margin: clamp(12px, 2vw, 28px) var(--nu-coluna) clamp(56px, 7vw, 104px); padding: 0; border-top: 1px solid var(--nu-hn-fio); }
.esi__lista li { border-bottom: 1px solid var(--nu-hn-fio); }
/* a folga de 12px passa da coluna: a frase alinha com o título, e o fundo do hover não encosta nela nem a faz quebrar de novo */
.esi__linha {
  display: grid; grid-template-columns: minmax(0, 1fr) 220px 28px; align-items: center; column-gap: clamp(24px, 4vw, 64px);
  margin-inline: -12px; padding: clamp(28px, 3.4vw, 48px) 12px;
  color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; transition: background .25s;
}
.esi__achado {
  margin: 0; max-width: 30ch; color: var(--nu-hn-tinta); text-wrap: pretty;
  font: 300 clamp(25px, 2.7vw, 38px)/1.16 var(--nu-hn-serifa); letter-spacing: -.02em;
}
.esi__fonte { display: grid; gap: 4px; margin: 0; color: var(--nu-hn-cinza-2); font-size: 15px; line-height: 1.4; font-variant-numeric: tabular-nums; }
.esi__seta {
  display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; border-radius: 50%;
  color: var(--nu-hn-tinta); box-shadow: inset 0 0 0 1px var(--nu-hn-fio-2); transition: background .25s, color .25s;
}
.esi__linha:focus-visible { outline: 2px solid var(--nu-hn-azul); outline-offset: 2px; }
@media (hover: hover) and (pointer: fine) {
  .esi__linha:hover { background: color-mix(in srgb, var(--nu-hn-azul) 4%, transparent); }
  .esi__linha:hover .esi__seta { background: var(--nu-hn-tinta); color: var(--nu-hn-branco); }
}

.esi__citar { margin: 0; max-width: 58ch; color: var(--nu-gray-3); font-size: var(--nu-fs-lg); line-height: 1.6; text-wrap: pretty; }
.esi__citar a { color: var(--nu-blue-text); text-decoration: underline; text-underline-offset: 3px; overflow-wrap: anywhere; }

/* no celular a fonte desce para baixo da frase e a seta fica ao lado dela */
@media (max-width: 760px) {
  .esi__linha { grid-template-columns: minmax(0, 1fr) 28px; row-gap: 14px; }
  .esi__achado { grid-column: 1 / -1; max-width: none; }
}
@media (prefers-reduced-motion: reduce) { .esi__linha, .esi__seta { transition: none; } }
</style>
