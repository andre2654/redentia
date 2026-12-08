<script setup lang="ts">
// A MOLDURA NOVA (07/12/2026, o dono aprovou o redesenho do site inteiro no
// canvas e mandou levar a tudo: "faça pra tudo já"). Uma moldura só para o site
// todo ("A regra do formato"): no computador, a lateral creme com a marca, a
// busca, o menu curto e o resumo de quem vê (MolduraLateral); no celular, o topo
// fino e a barra de baixo com Início, Carteira, Explorar e WhatsApp. Saíram o
// header com os menus Ferramentas e Informações (NuHeader), a régua do mercado
// (NuMarketTicker) e a barra de pergunta flutuante (ChatBarra): a conversa mora
// DENTRO da página agora (NuConversa). Contrato: docs/aportou/moldura-nova.md.
//
// O que a página pode declarar (definePageMeta):
//   azul: true            a página abre com o NuAzul: no celular o topo fino vai
//                         por cima dele, em branco (o azul sobe até o alto)
//   conversaPropria: true a página põe a NuConversa onde quer; sem isso, a
//                         moldura põe uma de uma linha no fim do conteúdo,
//                         antes do rodapé (nenhuma página fica sem a pergunta)
// As duas são lidas da rota (route.meta), que existe antes do layout desenhar:
// o HTML do servidor e a hidratação saem iguais.
//
// Faixa contextual (PR-R6): as páginas que declaram seções (useSectionRail)
// continuam com o rail de seções, agora no alto da coluna de conteúdo.
import { temConversaDeReserva } from '~/utils/moldura'

const railSections = useState<RailState | null>('nu:section-rail', () => null)
const route = useRoute()
const painel = useChatPainel()
const sobreAzul = computed(() => route.meta.azul === true)
// a conversa de reserva: só se a página não pôs a dela, e só nas páginas de
// conteúdo (a regra e o porquê: temConversaDeReserva, utils/moldura.ts)
const conversaDaMoldura = computed(() => route.meta.conversaPropria !== true && temConversaDeReserva(route.path) && !painel.aberto.value)
</script>

<template>
  <div class="nu-shell nmo" :class="{ 'nmo--azul': sobreAzul }">
    <MolduraLateral />
    <div class="nmo__coluna">
      <!-- o topo fino do celular; nas páginas com azul ele vai por cima do azul, logo acima do <main> -->
      <MolduraTopoCel v-if="!sobreAzul" />
      <!-- Aviso de cookies no fluxo, no alto da coluna: não cobre a marca nem a lateral. -->
      <ConsentBanner />
      <NuSectionRail v-if="railSections" />
      <!-- A faixa do recado do André (26/10/2026, pedido do dono): abre a
           janela NuRecado e some sozinha na data do recado. -->
      <NuRecadoFaixa />
      <div class="nmo__palco">
        <MolduraTopoCel v-if="sobreAzul" sobre-azul />
        <main>
          <slot />
        </main>
      </div>
      <div v-if="conversaDaMoldura" class="nmo__conversa">
        <NuConversa variante="linha" />
      </div>
      <!-- O rodapé fica dentro da coluna: ele carrega os links que o Google
           segue (calculadoras, recursos, empresa). Sem o convite da newsletter
           antes dele (02/11/2026, dono: "já tem no footer"). -->
      <NuFooter />
    </div>
    <MolduraBarraCel />
    <!-- Sem modal de anúncio: o NuMcpPromo (o pop-up que abria 5 s depois de
         entrar) saiu de vez em 15/10/2026, a pedido do dono. Não remonte
         anúncio por cima da página sem decisão dele. -->
    <!-- A folha de cadastro (21/10/2026): o que pedia conta abre esta folha em
         vez de mandar para o /login. Fechada até um gatilho chamar
         useCadastroFolha().abrir(). -->
    <CadastroFolha />
    <!-- O onboarding obrigatório ("O que te trouxe aqui?") saiu em 02/11/2026,
         a pedido do dono: o quiz da assinatura já pergunta o que importa. -->
    <!-- O recado do André (26/10/2026, o dia vermelho depois do 2º turno):
         decisão do dono. Abre sozinho uma vez para quem está logado, fora das
         páginas de busca; a faixa acima abre para todo mundo. Some sozinho na
         data de useRecado. -->
    <NuRecado />
    <!-- "Converse com o seu dinheiro" (06/12/2026, pedido do dono): a janela que
         apresenta a Aportou no WhatsApp. Abre sozinha uma vez, só para quem
         tem conta, só no Início e na carteira, nunca na visita em que a conta
         nasceu e depois do recado; ?converse=1 abre sempre. As travas estão em
         utils/converse.ts e utils/convites.ts. -->
    <NuConverse />
    <!-- O chat em painel (02/11/2026): o painel à direita e o cursor mágico que
         mostra pedaços da página à Aportou. A pergunta nasce na NuConversa da
         página (a barra flutuante ChatBarra saiu com a moldura nova); o painel
         fica solto por cima da página, que não encolhe (X1ChatPainel). -->
    <ChatPainel />
    <ChatSeletor />
    <!-- A janelinha de espiar ativo (03/11/2026, pedido do dono): o clique num
         link para /asset/X abre um cartão no canto em vez da página
         (plugins/espiar-ativo.client.ts); maximizar leva à página. -->
    <EspiarAtivo />
    <!-- O quiz da assinatura, um só no site: abre da oferta (/assinar, paywall)
         e do chat, quando quem entrou e não assina pergunta (ChatPainel). -->
    <AssinaturaQuiz />
  </div>
</template>

<style scoped>
/* overflow-x: CLIP (não hidden) — hidden transforma o shell em scroll
   container e mata o position:sticky da lateral; clip corta igual sem isso. */
.nu-shell { min-height: 100vh; background: var(--nu-page); overflow-x: clip; display: flex; align-items: stretch; }
.nmo__coluna {
  /* a coluna de conteúdo: 1080 no máximo, 48px de respiro dos lados no computador
     (o quadro), 20 no celular. --nu-coluna é a margem que as seções antigas já usam. */
  --nu-coluna: max(clamp(20px, 4vw, 48px), calc((100% - 1080px) / 2));
  position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column;
}
/* o palco segura o topo fino que vai por cima do azul (position: absolute) */
.nmo__palco { position: relative; flex: 1; display: flex; flex-direction: column; }
main { flex: 1; }
/* o respiro de seção em cima: a conversa é um bloco próprio, não um convite a mais do bloco anterior */
.nmo__conversa { padding: var(--nu-respiro-secao) var(--nu-coluna) 64px; }
@media (max-width: 1023px) {
  /* a barra de baixo é fixa: a coluna desconta a altura dela, e o fim da página não fica embaixo */
  .nmo__coluna { padding-bottom: calc(64px + env(safe-area-inset-bottom)); }
  /* o topo fino vai por cima do azul: o NuAzul reserva o espaço dele */
  .nmo--azul .nmo__coluna { --nmo-sobre-azul: 56px; }
  .nmo__conversa { padding: var(--nu-respiro-secao) var(--nu-coluna) 40px; }
}
</style>
