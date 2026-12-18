<script setup lang="ts">
// A home nova do visitante (14/12/2026). O dono pediu o visual da branch (papel
// claro, serifa leve, o céu) com a "facilidade e fluidez de entendimento" de
// AbacatePay, Ramp, Decade e Pierre, e depois: "adapte nossa home nesse estilo,
// de um jeito robusto e veloz (para a navegação ficar fluida)". O desenho é o do
// canvas "Aportou · Home e carteira, direção nova"; os motivos de cada decisão
// estão em docs/aportou/direcao-nova/README.md.
//
// A ordem: a promessa dos 2.000 cenários com a conversa no WhatsApp na primeira
// dobra (HomeNovaAbertura) → o exemplo que a pessoa mexe (HomeNovaCenarios) → a
// carteira de exemplo em quatro blocos (HomeNovaGrade) → o que acontece
// no clique, perguntas, ferramentas e o fecho (HomeNovaFim).
//
// Robusta e veloz, por construção:
//  - a página inteira sai pronta no HTML do servidor e não busca dado nenhum
//    (a home antiga do visitante buscava a bolsa e os rankings no cliente);
//  - os gráficos são SVG desenhado de antemão; os dois leques que só aparecem
//    no clique ficam num pedaço à parte (HomeNovaCenarios);
//  - o filme só baixa quando a pessoa dá play. As figurinhas têm alternativa
//    estática para quem prefere movimento reduzido;
//  - o que está abaixo da dobra usa content-visibility: o navegador só calcula
//    quando chega perto;
//  - a serifa é um arquivo de 22 KB, com preload só aqui e reserva na medida;
//  - os botões são <NuxtLink>: o Nuxt já baixa o /assinar quando o botão entra
//    na tela, e o clique troca de página sem recarregar.
//
// As classes hn-* deste arquivo são a base comum das quatro partes (botão,
// serifa, rótulo, colunas). O estilo é global de propósito, com prefixo, porque
// as partes são componentes separados; cada parte tem o seu <style scoped>.
useHead({
  link: [{ rel: 'preload', href: '/fonts/newsreader-latin.v1.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' }],
})
</script>

<template>
  <div class="hn">
    <HomeNovaAbertura />
    <HomeNovaCenarios />
    <HomeNovaGrade />
    <HomeNovaFim />
  </div>
</template>

<style>
.hn { background: var(--nu-hn-papel); color: var(--nu-hn-tinta); font-family: var(--nu-font); font-weight: 400; font-variant-numeric: tabular-nums; }
.hn h1, .hn h2, .hn h3, .hn p { margin: 0; font-weight: inherit; }
.hn-se { font-family: var(--nu-hn-serifa); font-weight: 300; letter-spacing: -.02em; line-height: 1.04; }
.hn .hn-se { font-weight: 300; }
.hn-mo { font-family: var(--nu-hn-mono); font-size: 11px; letter-spacing: .08em; text-transform: uppercase; }
.hn-col { max-width: 1320px; margin-inline: auto; padding-inline: clamp(20px, 2.4vw, 32px); }
.hn-larga { max-width: 1400px; margin-inline: auto; padding-inline: clamp(12px, 1.5vw, 20px); }
.hn-secao { margin-top: clamp(50px, 6vw, 84px); }
/* abaixo da dobra: o navegador só calcula o trecho quando ele se aproxima da tela */
.hn-depois { content-visibility: auto; contain-intrinsic-size: auto 720px; }
.hn-h2 { font-size: clamp(34px, 4vw, 58px); }
.hn-h2--menor { font-size: clamp(30px, 3.2vw, 46px); }
.hn-apagado { color: var(--nu-hn-cinza); }
.hn-cabeca { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px; margin-bottom: 36px; }


.hn-bt { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 20px; border: 0; border-radius: 6px; font: 500 15px var(--nu-font); white-space: nowrap; text-decoration: none; cursor: pointer; transition: transform .25s var(--nu-ease-saida), box-shadow .25s, background .25s; }
.hn-bt--tinta, .hn-bt--tinta:hover { background: var(--nu-hn-tinta); color: var(--nu-hn-branco); }
.hn-bt:focus-visible { outline: 2px solid var(--nu-hn-azul); outline-offset: 3px; }
.hn-bt:active { transform: translateY(0) scale(.985); }
.hn-seta { flex: none; transition: transform .25s var(--nu-ease-saida); }

.hn-banco { display: inline-flex; flex: none; width: 26px; height: 26px; border-radius: 50%; background: var(--nu-hn-branco); box-shadow: inset 0 0 0 1px var(--nu-hn-fio); overflow: hidden; }
.hn-banco--28 { width: 28px; height: 28px; }
.hn-banco img { display: block; width: 100%; height: 100%; filter: grayscale(1) contrast(1.05); }

@media (hover: hover) and (pointer: fine) {
  .hn-bt:hover { transform: translateY(-1px); box-shadow: var(--nu-hn-sombra-botao); }
  .hn-bt--tinta:hover { background: var(--nu-hn-tinta-azul); }
  .hn-bt:hover .hn-seta { transform: translateX(3px); }
}
@media (max-width: 900px) { .hn-so-largo { display: none; } }
@media (prefers-reduced-motion: reduce) { .hn-bt, .hn-seta { transition: none; } }
</style>
