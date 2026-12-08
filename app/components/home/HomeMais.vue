<script setup lang="ts">
// "De graça, sem conta." (31/10/2026): a aba Mais do app trazida para o site.
// Uma lista calma de destinos no lugar de quatro seções que a home empilhava:
// o Explore ("Explore por onde começar."), o Tesouro Direto, as notícias e o
// carrossel do blog. Cada linha leva à página que já faz aquilo melhor que um
// resumo na home, e a home continua apontando para todas (links internos).
// A preço teto vem primeiro de propósito: é a página que traz 71% dos cliques
// orgânicos do site (GSC, 90 dias até 28/10/2026).
// O molde é o da linha do Explore que saiu (fundo claro, título 800, uma linha
// cinza, o círculo azul com a seta), só que em grade de duas colunas.
//
// Aportou (11/11/2026): a seção é o creme da página, com o eyebrow da marca.
// Segunda rodada, no mesmo dia: as linhas viraram os cartões do quadro Home
// ("Só quer fazer uma conta? Pode."): o cartão creme (--nu-band, raio 28, a
// sombra de fio) com um ícone de traço cobalto, o nome em 800, a frase e o
// "Abrir" com a seta. Ao passar o ponteiro o cartão sobe 2 px, ganha a sombra
// de cartão flutuando e a seta anda 3 px. Os oito destinos, os textos, os
// links e a ordem são os mesmos; no celular o cartão deita (ícone, texto, seta)
// para a lista não dobrar de altura.
//
// Robustez (11/11/2026): o cartão clicável é o da base (.nu-cartao--vivo: sobe
// 2 px com a sombra de cartão erguido em 280 ms, afunda ao apertar, anel de
// foco de 3 px); o "Abrir" ganha o sublinhado que aparece, como o NuLinkSeta;
// a entrada é o v-revelar em cascata de 60 ms; a seção respira no ritmo do
// sistema, na coluna de 1.240.
// o desenho de cada ícone (traço de 2 px, 24 × 24): só os caminhos
const DESTINOS = [
  { t: 'Preço teto', d: 'Quanto pagar por uma ação, por cinco métodos.', href: '/calculadora/preco-teto', i: ['M3 5h18', 'M5.5 20v-7', 'M12 20V9.5', 'M18.5 20v-5', 'M3 20h18'] },
  { t: 'Calculadoras', d: 'Juros compostos, dividendos, aposentadoria e IR.', href: '/calculadoras', i: ['M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z', 'M8.5 7.5h7', 'M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01'] },
  { t: 'Rankings', d: 'A B3 em fila: dividendos, preço, lucro e momento.', href: '/rankings', i: ['M9 21V8h6v13', 'M9 13H3.5v8', 'M15 15.5h5.5V21', 'M2 21h20'] },
  { t: 'Tesouro Direto', d: 'Todos os títulos, com a taxa de hoje.', href: '/tesouro', i: ['M2.5 10 12 4l9.5 6Z', 'M5 21V10M9.7 21V10M14.3 21V10M19 21V10', 'M3 21h18'] },
  { t: 'Teses', d: 'As ideias de investimento que a IA revisa todo dia.', href: '/teses', i: ['M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2.2h5c.1-1 .5-1.7 1.1-2.2A6 6 0 0 0 12 3Z', 'M9.5 19h5M10.5 21.5h3'] },
  { t: 'Notícias', d: 'O que mexe com o mercado, com a leitura da IA.', href: '/noticias', i: ['M4 5h13v14H6a2 2 0 0 1-2-2V5Z', 'M17 9h3v8a2 2 0 0 1-2 2h-1', 'M7.5 9h6M7.5 12.5h6M7.5 16h3.5'] },
  { t: 'Guias', d: 'Do primeiro investimento ao imposto de renda.', href: '/guias', i: ['M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2Z', 'M12 6.5v13'] },
  { t: 'Glossário', d: 'O mercado sem jargão.', href: '/glossario', i: ['M3.5 18 8 6l4.5 12', 'M5.2 14h5.6', 'M16 9h4.5M16 13.5h4.5M16 18h4.5'] },
] as const
</script>

<template>
  <!-- Segunda passada (08/12/2026): o mesmo desenho das outras listas de destinos do site (NuCartaoLink em
       .nu-grade-cartoes, o ícone no .nu-icone), o título de seção à esquerda e o rótulo sem caixa alta. Os oito
       destinos, os textos, os links, a ordem e o H2 são os mesmos. -->
  <section class="hms nu-secao nu-secao--bloco" aria-labelledby="hms-titulo">
    <div class="nu-secao__cabeca">
      <div class="hms__cabeca">
        <p class="nu-secao__rotulo">Ferramentas abertas</p>
        <h2 id="hms-titulo" class="nu-secao__titulo">De graça, sem conta.</h2>
        <p class="nu-secao__dek">As ferramentas abertas da Aportou, para estudar antes de investir.</p>
      </div>
    </div>
    <nav aria-label="Ferramentas abertas">
      <ul class="nu-grade-cartoes">
        <li v-for="x in DESTINOS" :key="x.href">
          <NuCartaoLink :to="x.href" :titulo="x.t" :texto="x.d">
            <template #icone>
              <span class="nu-icone" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path v-for="d in x.i" :key="d" :d="d" /></svg></span>
            </template>
          </NuCartaoLink>
        </li>
      </ul>
    </nav>
    <p class="hms__direto">
      <NuxtLink to="/calculadora/juros-compostos">Juros compostos</NuxtLink>
      <NuxtLink to="/calculadora/acoes">Simulador de ações</NuxtLink>
      <NuxtLink to="/ranking/mais-baratas-graham">Lista de Graham</NuxtLink>
    </p>
  </section>
</template>

<style scoped>
.hms { padding-inline: var(--nu-coluna); }
.hms__cabeca { display: flex; flex-direction: column; gap: 8px; }
.hms__direto { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 20px 0 0; }
.hms__direto a { color: var(--nu-gray); font-size: 15px; font-weight: var(--nu-w-medio); text-decoration: underline; text-decoration-color: var(--nu-line); text-underline-offset: 3px; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.hms__direto a:hover { color: var(--nu-ink); }
.hms__direto a:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: var(--nu-r-tag-p); }
</style>
