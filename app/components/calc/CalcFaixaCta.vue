<script setup lang="ts">
// A faixa do fim das calculadoras, de ponta a ponta da tela (dono, 21/10/2026:
// "nas telas da calculadora deixe esse card ocupando toda a largura" e "deixe
// esse CTA mais impressionante"). Antes era um cartão azul de 1080 px dentro
// da última faixa de texto, repetido em cada página com o próprio CSS.
// Agora é uma faixa no azul da Redentia (o dono testou o fundo escuro e pediu
// o azul de volta), com luz branca e azul-clara que se mexe devagar atrás do
// título, o botão principal em branco e, embaixo, quatro cápsulas de vidro com
// o que a conta dá. Tudo isso existe: contas guardadas, o resumo das 7h30, a
// carteira pelo Open Finance (no /carteira) e o chat. A preço-teto segue com o
// cartão dela (veto do dono).
// Aportou (11/11/2026): a faixa virou o PAINEL AZUL da marca, o mesmo do fecho
// da home: o gradiente cobalto, raio 40, pousado sobre o creme da página e
// ocupando a largura inteira do conteúdo, com o corte gigante branco a 8% no
// canto (no lugar das três luzes que andavam sem parar: a marca só tem
// animação infinita no anel do input e no esqueleto), o título em 800, a
// chamada principal na pílula com a seta no círculo e as cápsulas como chips
// sobre o azul.
// Ela aparece duas vezes nas calculadoras: compacta, logo depois da conta e das
// tags ("coloque uma seção CTA abaixo dos cards das calculadoras, abaixo das
// tags"), e inteira no fim da página.
// Robustez (11/11/2026): uma chamada só no painel. A principal segue na
// pílula creme com a seta (NuBotaoSeta); a segunda virou o link com seta da
// base (NuLinkSeta claro), em vez de uma segunda pílula ao lado. A entrada é o
// v-revelar (título, texto, ações e cápsulas em cascata de 60ms), que nunca
// esconde nada: antes a faixa ficava invisível esperando o observador (e
// saía vazia na impressão e na foto da página inteira).
// Repasse da identidade (07/12/2026): o painel azul de ponta a ponta saiu.
// A faixa é o cartão branco do canvas, na régua da coluna: o título de seção
// (30px, 500) e o texto à esquerda, a chamada à direita, e o que a conta dá
// em pílulas claras embaixo. Um azul por tela: a compacta (a do meio) usa o
// carvão; a do fim, o azul em pílula de 48px. Os textos, o H2 e os destinos
// são os de sempre.
// C1Folha (07/12/2026): o botão principal também aceita `{ label; gesto }`.
// Para o visitante ele abre a folha de conta com o gesto do assunto (o
// 'guardar' guarda a conta que está na tela); quem já tem conta segue para
// `comConta`, o destino de antes.
import type { GestoDaPagina } from '~/composables/useCadastroFolha'

type Chamada = { label: string; to: string } | { label: string; gesto: GestoDaPagina; comConta?: string }

defineProps<{
  titulo: string
  texto: string
  /** o botão creme, o principal: um link, ou o gesto da folha de conta */
  primario: Chamada
  /** a segunda chamada: o link com seta, em branco */
  secundario: Chamada
  /** a versão do meio da página, logo depois da conta e das tags: menos alta */
  compacta?: boolean
}>()

const gestos = useGestoDaPagina()
function clicar(c: Chamada) {
  if ('gesto' in c) void gestos.pedir(c.gesto, c.comConta)
}

const BENEFICIOS = [
  { texto: 'Contas guardadas', d: ['M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4-6.5 4v-16a1 1 0 0 1 1-1z'] },
  { texto: 'Resumo das 7h30', d: ['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z', 'M12 7.5V12l3 2'] },
  { texto: 'Carteira conectada', d: ['M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z', 'M15 3.8A8.5 8.5 0 0 1 20.2 9H15z'] },
  { texto: 'Pergunte à IA', d: ['M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.1A8 8 0 1 1 20 12z'] },
]
</script>

<template>
  <section class="cft" :class="{ 'cft--compacta': compacta }">
    <div v-revelar="{ alvo: 'filhos', passo: 60 }" class="cft__painel nu-cartao-b">
      <div class="cft__miolo">
        <h2 class="cft__titulo">{{ titulo }}</h2>
        <p class="cft__texto">{{ texto }}</p>
      </div>
      <div class="cft__acoes">
        <NuBotaoSeta :to="'to' in primario ? primario.to : undefined" :variante="compacta ? 'carvao' : 'azul'" tamanho="m" @click="clicar(primario)">{{ primario.label }}</NuBotaoSeta>
        <NuLinkSeta :to="'to' in secundario ? secundario.to : undefined" class="cft__link" @click="clicar(secundario)">{{ secundario.label }}</NuLinkSeta>
      </div>
      <ul class="cft__beneficios" aria-label="O que a conta dá">
        <li v-for="b in BENEFICIOS" :key="b.texto" class="cft__beneficio">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path v-for="d in b.d" :key="d" :d="d" /></svg>
          {{ b.texto }}
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.cft { padding: var(--nu-respiro-secao) var(--nu-coluna) 0; }
/* o cartão branco: texto à esquerda, a chamada à direita, as pílulas embaixo */
.cft__painel {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 24px 40px;
  padding: 32px;
}
.cft__miolo { min-width: 0; }
.cft__titulo {
  margin: 0; max-width: 640px; color: var(--nu-ink);
  font-size: var(--nu-fs-secao); font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.15; text-wrap: balance;
}
.cft__texto {
  margin: 8px 0 0; max-width: 620px; color: var(--nu-gray);
  font-size: var(--nu-fs-secao-dek); font-weight: var(--nu-w-texto); line-height: 1.6; text-wrap: pretty;
}
.cft__acoes { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
.cft__link { font-size: 15px; }

/* o que a conta dá: pílulas claras no pé do cartão, depois do fio */
.cft__beneficios {
  grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 24px 0 0; list-style: none;
  border-top: 1px solid var(--nu-cartao-fio);
}
.cft__beneficio {
  display: inline-flex; align-items: center; gap: 7px; min-height: 32px; padding: 0 13px; border-radius: var(--nu-r-pill);
  background: var(--nu-painel); box-shadow: inset 0 0 0 1px var(--nu-painel-fio);
  color: var(--nu-ink); font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap;
}
.cft__beneficio svg { color: var(--nu-blue-text); }

@media (max-width: 760px) {
  .cft__painel { grid-template-columns: minmax(0, 1fr); gap: 20px; padding: 24px 20px; }
  .cft__acoes { align-items: stretch; }
  .cft__acoes :deep(.nbs) { width: 100%; }
  .cft__acoes .cft__link { align-self: flex-start; }
  .cft__beneficios { padding-top: 20px; }
}
</style>
