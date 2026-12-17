<script setup lang="ts">
// O traço azul destaca o que diferencia cada ferramenta. O rótulo continua visível no toque.
interface Atalho {
  nome: string
  to: string
  rotulo?: string
  desenho: string
  destaque: string
}
const grupos: { titulo: string; links: Atalho[] }[] = [
  {
    titulo: 'Simular',
    links: [
      {
        nome: 'Preço teto', to: '/calculadora/preco-teto',
        desenho: 'M3 20h18M6 16v-3m6 3V8m6 8v-6',
        destaque: 'M3 6V4h18v2',
      },
      {
        nome: 'Juros compostos', to: '/calculadora/juros-compostos',
        desenho: 'M3 20h18M4 16c7 0 12-4 15-12',
        destaque: 'm14 6 5-2 2 5',
      },
      {
        nome: 'Ações', to: '/calculadora/acoes', rotulo: 'Simulador de ações',
        desenho: 'M4 8v3m0 6v3M2 11h4v6H2zM20 3v3m0 6v3m-2-9h4v6h-4z',
        destaque: 'M12 5v3m0 7v3M10 8h4v7h-4z',
      },
      {
        nome: 'Mais cálculos', to: '/calculadoras', rotulo: 'Mais cálculos, todas as calculadoras',
        desenho: 'M6 3h12q2 0 2 2v14q0 2-2 2H6q-2 0-2-2V5q0-2 2-2ZM8 12h.1m3.9 0h.1m3.9 0h.1M8 16h.1m3.9 0h.1m3.9 0h.1',
        destaque: 'M8 7h8',
      },
    ],
  },
  {
    titulo: 'Comparar',
    links: [
      {
        nome: 'Rankings', to: '/rankings',
        desenho: 'M8.5 10h-6v10h19v-7h-6',
        destaque: 'M8.5 20V4h7v16',
      },
      {
        nome: 'Lista de Graham', to: '/ranking/mais-baratas-graham',
        desenho: 'M4 5h16M4 10h7M4 15h4M4 20h4',
        destaque: 'M20 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-1 3 3 3',
      },
      {
        nome: 'Tesouro Direto', to: '/tesouro',
        desenho: 'M3 9l9-6 9 6H3Zm0 12h18M5 18h14',
        destaque: 'M6 12v3m4-3v3m4-3v3m4-3v3',
      },
    ],
  },
  {
    titulo: 'Acompanhar',
    links: [
      {
        nome: 'Notícias', to: '/noticias',
        desenho: 'M18 8h3v10a2 2 0 0 1-4 0V4H3v14q0 2 2 2h14M6.5 12.5h7m-7 3.5h4',
        destaque: 'M6.5 8.5h7',
      },
      {
        nome: 'Teses', to: '/teses',
        desenho: 'M14 3H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V9l-6-6Zm0 0v6h6',
        destaque: 'm7.5 16.5 3.5-4 2.5 2 3-3',
      },
      {
        nome: 'Guias', to: '/guias',
        desenho: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
        destaque: 'M16 5v7l2-1.5 2 1.5V5',
      },
      {
        nome: 'Glossário', to: '/glossario',
        desenho: 'M19 21H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h12v12H7a3 3 0 0 0-3 3m13-3v6',
        destaque: 'm9 12 3-6 3 6m-5-2h4',
      },
    ],
  },
]
</script>

<template>
  <nav class="hms" aria-label="Ferramentas e conteúdo">
    <div class="hms__grupos">
      <section v-for="grupo in grupos" :key="grupo.titulo" :aria-label="grupo.titulo">
        <h2>{{ grupo.titulo }}</h2>
        <div class="hms__links">
          <NuxtLink v-for="link in grupo.links" :key="link.to" :to="link.to" :aria-label="link.rotulo">
            <span class="hms__icone">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path :d="link.desenho" />
                <path class="hms__detalhe" :d="link.destaque" />
              </svg>
            </span>
            <span>{{ link.nome }}</span>
          </NuxtLink>
        </div>
      </section>
    </div>
  </nav>
</template>

<style scoped>
.hms {
  container: atalhos / inline-size;
  margin: clamp(18px, 2vw, 32px) var(--nu-coluna) clamp(36px, 4vw, 64px);
  color: var(--nu-hn-tinta);
}
.hms__grupos {
  --lado: clamp(50px, 4.5cqi, 56px);
  display: grid;
  grid-template-columns: 4fr 3fr 4fr;
  gap: 4%;
}
section { min-width: 0; }
h2 {
  margin: 0 0 14px;
  font: 300 clamp(30px, 2.7cqi, 34px)/1.08 var(--nu-hn-serifa);
  letter-spacing: -.035em;
}
.hms__links { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0,1fr); }
a {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: inherit;
  font: 500 14px/1.25 var(--nu-font);
  text-decoration: none;
  text-align: center;
  text-wrap: balance;
  border-radius: 10px;
  scroll-margin-block: 90px 110px;
}
.hms__icone {
  display: grid;
  place-items: center;
  width: var(--lado);
  height: var(--lado);
  border-radius: 50%;
  color: var(--nu-navy);
  background: var(--nu-hn-painel);
}
a > span:last-child { max-width: min(96px, 94%); }
svg { width: 49%; }
.hms__detalhe { color: var(--nu-hn-azul); }
a:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 3px; }
a:is(:focus-visible, :active) .hms__icone { background: var(--nu-blue-bg); color: var(--nu-blue-text); }
@media (hover: hover) {
  a:hover { color: var(--nu-blue-text); }
  a:hover .hms__icone { color: inherit; background: var(--nu-blue-bg); }
}
@media (prefers-reduced-motion: no-preference) {
  a, .hms__icone { transition: color var(--nu-dur-rapida) var(--nu-ease-cor), background var(--nu-dur-rapida) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida); }
  @media (hover: hover) { a:hover .hms__icone { transform: translateY(-3px); } }
  a:active .hms__icone { transform: scale(.94); }
}
/* Os avisos já deixam respiro antes dos atalhos. Em notebooks, preserve espaço para o chat. */
@media (min-width: 1030px) and (min-height: 840px) and (max-height: 960px) {
  .inicio:has(.avisos) ~ .hms { margin-top: 0; }
  @container atalhos (min-width: 916px) {
    .hms__grupos { --lado: 48px; }
    h2 { font-size: 30px; margin-bottom: 8px; }
    a { gap: 6px; }
  }
}
@container atalhos (max-width: 915px) {
  .hms__grupos { grid-template-columns: minmax(0,1fr); gap: 24px; }
  section { display: grid; grid-template-columns: 26% 1fr; }
  h2 { margin: 10px 0 0; }
  .hms__links { grid-template-columns: repeat(4,minmax(0,1fr)); }
}
@container atalhos (max-width: 610px) {
  .hms__grupos { --lado: clamp(44px, 14cqi, 54px); gap: 22px; }
  section { display: block; }
  h2 { font-size: 28px; margin: 0 0 12px; }
  a { font-size: clamp(13px, 4cqi, 14px); gap: 7px; }
  a > span:last-child { max-width: 100%; }
}
</style>
