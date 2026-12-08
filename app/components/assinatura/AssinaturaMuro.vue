<script setup lang="ts">
// O muro da /carteira (C1Muro, 07/12/2026): quem tem conta e não assina vê
// isto no lugar da carteira. VETO DO DONO (07/12/2026): quem não assina NÃO
// vê nem usa a carteira, nem de exemplo. Por isso o muro é a oferta pura:
// sem leque, sem amostra, sem ilustração de carteira (nada de
// AssinaturaExemplo, AssinaturaVitrine, HomeLeque ou CarteiraContent aqui).
// E sem preço: é a versão "Se o preço ficar no fim do quiz" do esboço (a
// decisão de 31/10/2026). O preço e o teste aparecem no resultado do quiz,
// antes do cartão.
//
// O botão abre o quiz (montado no layout) com a origem 'muro'. Cobrança
// pendente: o mesmo cartão leva ao portal da Stripe (trocar o cartão), sem
// quiz e sem Checkout novo.
//
// Do esboço ficaram de fora, por não estarem confirmados no código hoje:
//  - "15% · a linha do aviso" (o detector de concentração do motor de avisos
//    usa outra regra: 10% do mesmo emissor somado em dois ou mais papéis);
//  - "Cancele em um toque" (o cancelamento é pelo portal da Stripe, em
//    Configurações; não é um toque);
//  - "Nenhum banco conectado ainda" no topo (quem já assinou e cancelou pode
//    ter banco conectado).
import { linkDoWhatsapp } from '~/utils/converse'

const props = defineProps<{ pendente?: boolean }>()

const { abrir } = useQuizAssinatura()
const { origem, medir } = useConvites()
const { primeiraAssinatura, abrindoPortal, erroPortal, gerenciar } = useAssinatura()

const whatsapp = linkDoWhatsapp(undefined, 'Oi! Meu banco não conectou na Aportou.')

// os bancos do selo (as iniciais, como no esboço): a fila de avatares antes da frase
const BANCOS = [
  { sigla: 'xp', nome: 'XP', tom: 'tinta' },
  { sigla: 'it', nome: 'Itaú', tom: 'creme' },
  { sigla: 'nu', nome: 'Nubank', tom: 'azul' },
] as const

// o que a carteira faz, em números que o produto cumpre hoje
const NUMEROS = [
  {
    k: 'bancos', icone: 'cadeado', numero: '100+', rotulo: 'bancos e corretoras',
    texto: 'Somados pelo Open Finance. Só leitura: a Aportou nunca move o seu dinheiro.',
  },
  {
    k: 'resumo', icone: 'calendario', numero: '7h30', rotulo: 'o resumo do dia',
    texto: 'O mercado e a sua carteira num resumo, todo dia antes do pregão.',
  },
  {
    k: 'futuros', icone: 'alta', numero: '2.000', rotulo: 'futuros testados',
    texto: 'Onde a carteira pode estar daqui a 5 anos, em dinheiro de hoje.',
  },
] as const

function verCarteira() {
  abrir(origem('muro'))
}
function atualizarPagamento() {
  if (abrindoPortal.value) return
  void gerenciar()
}

onMounted(() => medir('muro_visto', { origem: origem('muro'), pendente: String(!!props.pendente) }))
</script>

<template>
  <div class="amu">
    <!-- o topo cobalto: a promessa da carteira, sem carteira nenhuma -->
    <section class="amu__topo" aria-labelledby="amu-titulo">
      <div class="amu__brilho amu__brilho--a" aria-hidden="true" />
      <div class="amu__brilho amu__brilho--b" aria-hidden="true" />
      <div class="amu__topo-in">
        <p class="amu__onde">Carteira</p>
        <h1 id="amu-titulo" class="amu__h1">Sua carteira inteira, numa tela só.</h1>
        <p class="amu__dek">Todos os seus bancos somados. A Aportou vigia e avisa quando algo pede atenção.</p>
      </div>
    </section>

    <div class="amu__coluna">
      <!-- a oferta: sem a linha da cobrança (o preço vem no fim do quiz) -->
      <section class="amu__cartao" :aria-label="pendente ? 'Atualizar o pagamento para ver a sua carteira' : 'Assinar para ver a sua carteira'">
        <div class="amu__corpo">
          <div class="amu__texto">
            <span class="amu__selo">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
              {{ pendente ? 'Pagamento pendente' : 'Só para quem assina' }}
            </span>
            <h2 class="amu__h2">
              <template v-if="pendente">A cobrança não passou. Atualize o cartão e a sua carteira volta na hora.</template>
              <template v-else>Conecte os seus bancos. A sua carteira aparece aqui, com tudo somado.</template>
            </h2>
            <span v-if="!pendente" class="amu__bancos">
              <span class="amu__avas" aria-hidden="true">
                <span v-for="b in BANCOS" :key="b.sigla" class="amu__ava" :class="`amu__ava--${b.tom}`">{{ b.sigla }}</span>
              </span>
              XP, Itaú, Nubank e mais de 100 bancos.
            </span>
          </div>

          <div class="amu__acao">
            <NuBotaoSeta v-if="pendente" tamanho="g" largo :loading="abrindoPortal" @click="atualizarPagamento">
              {{ abrindoPortal ? 'Abrindo o portal' : 'Atualizar o pagamento' }}
            </NuBotaoSeta>
            <NuBotaoSeta v-else tamanho="g" largo @click="verCarteira">Ver a minha carteira</NuBotaoSeta>
            <p v-if="pendente && erroPortal" class="amu__erro" role="alert">{{ erroPortal }}</p>
            <p class="amu__nota">
              <template v-if="pendente">O cartão é trocado no portal seguro da Stripe.</template>
              <template v-else-if="primeiraAssinatura">Três perguntas e o teste de 3 dias. A carteira abre depois de conectar.</template>
              <template v-else>Três perguntas e a assinatura. A carteira abre depois de conectar.</template>
            </p>
          </div>
        </div>

        <!-- o que tira o medo de conectar -->
        <div class="amu__pe">
          <span class="amu__garantia">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
            <span class="amu__so-pc">Só leitura, pelo Open Finance. Regulado pelo Banco Central.</span>
            <span class="amu__so-cel">Só leitura. Regulado pelo Banco Central.</span>
          </span>
          <component :is="whatsapp ? 'a' : 'span'" class="amu__garantia" v-bind="whatsapp ? { href: whatsapp, target: '_blank', rel: 'noopener' } : {}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8.4 19z" /><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.6-2-1-1 .8c-1-.4-1.8-1.2-2.2-2.2l.8-1-1-2z" /></svg>
            <span class="amu__so-pc">Se o seu banco não conectar, a gente ajuda pelo WhatsApp.</span>
            <span class="amu__so-cel">Banco não conectou? Ajuda pelo WhatsApp.</span>
          </component>
        </div>
      </section>

      <!-- o que a carteira faz: só números e frases, nenhuma carteira de exemplo -->
      <section class="amu__faz" aria-labelledby="amu-faz">
        <h2 id="amu-faz" class="amu__faz-h">O que a carteira faz</h2>
        <div class="amu__nums">
          <div v-for="n in NUMEROS" :key="n.k" class="amu__num">
            <span class="amu__icone" aria-hidden="true">
              <svg v-if="n.icone === 'cadeado'" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
              <svg v-else-if="n.icone === 'calendario'" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
              <svg v-else width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>
            </span>
            <span class="amu__num-txt">
              <span class="amu__num-cab">
                <span class="amu__numero">{{ n.numero }}</span>
                <span class="amu__rotulo">{{ n.rotulo }}</span>
              </span>
              <span class="amu__num-d">{{ n.texto }}</span>
            </span>
          </div>
        </div>
      </section>

      <p class="amu__legal">A Aportou não é corretora e não recomenda compra ou venda.</p>
    </div>
  </div>
</template>

<style scoped>
.amu { background: var(--nu-page); color: var(--nu-ink); font-variant-numeric: tabular-nums; }

/* o topo cobalto, com o respiro de baixo que o cartão sobe para cobrir */
.amu__topo {
  position: relative; overflow: hidden; background: var(--nu-grad-cobalto); color: var(--nu-white);
  padding: clamp(28px, 3vw, 40px) var(--nu-coluna) calc(112px + clamp(40px, 5vw, 72px));
}
.amu__brilho {
  position: absolute; border-radius: var(--nu-r-pill); pointer-events: none;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--nu-blue-soft) 45%, transparent), transparent);
  animation: amu-brilho 6s ease-in-out infinite;
}
.amu__brilho--a { right: -120px; top: -230px; width: 700px; height: 520px; }
.amu__brilho--b { left: -160px; bottom: -240px; width: 560px; height: 400px; animation-delay: -3s; }
@keyframes amu-brilho { 0%, 100% { opacity: .55; transform: scale(1); } 50% { opacity: .95; transform: scale(1.06); } }
.amu__topo-in { position: relative; max-width: 1080px; margin: 0 auto; }
.amu__onde { margin: 0; display: flex; align-items: center; height: 40px; font-size: 15px; font-weight: var(--nu-w-medio); }
.amu__h1 {
  margin: clamp(24px, 3.4vw, 44px) 0 0; max-width: 980px;
  font-size: clamp(40px, 5vw, 68px); font-weight: var(--nu-w-display); letter-spacing: -0.045em; line-height: 1;
  text-shadow: 0 18px 50px color-mix(in srgb, var(--nu-navy) 35%, transparent); text-wrap: balance;
  animation: amu-entra .9s var(--nu-ease-saida) both;
}
.amu__dek { margin: 16px 0 0; max-width: 980px; color: var(--nu-blue-pale); font-size: clamp(15.5px, 1.5vw, 20px); font-weight: var(--nu-w-texto); line-height: 1.4; }
@keyframes amu-entra { from { opacity: 0; transform: translateY(8px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }

/* a coluna de 1.080 do esboço, que sobe 112 px sobre o topo */
.amu__coluna { position: relative; z-index: 2; max-width: 1080px; margin: -112px auto 0; padding: 0 0 clamp(24px, 3vw, 40px); box-sizing: content-box; }
@media (max-width: 1160px) { .amu__coluna { padding-inline: var(--nu-coluna); } }

.amu__cartao {
  overflow: hidden; border-radius: var(--nu-r-cartao-g); background: var(--nu-white);
  box-shadow: 0 0 0 1px var(--nu-ink-04), 0 14px 30px -14px color-mix(in srgb, var(--nu-navy) 26%, transparent), 0 46px 80px -40px color-mix(in srgb, var(--nu-blue-deep) 45%, transparent);
  animation: amu-entra .9s var(--nu-ease-saida) .3s both;
}
.amu__corpo { display: flex; align-items: stretch; gap: 36px; padding: 28px 28px 26px; }
.amu__texto { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.amu__selo { display: flex; align-items: center; gap: 8px; color: var(--nu-blue); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.amu__selo svg { flex: none; }
.amu__h2 { margin: 0; font-size: 27px; font-weight: var(--nu-w-display); letter-spacing: -0.03em; line-height: 1.16; text-wrap: balance; }
.amu__bancos { display: flex; align-items: center; gap: 12px; color: var(--nu-gray); font-size: var(--nu-fs-sm); }
.amu__avas { display: flex; flex: none; }
.amu__ava {
  display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: var(--nu-r-pill);
  font-size: 11px; font-weight: var(--nu-w-medio); box-shadow: 0 0 0 2px var(--nu-white);
}
.amu__ava + .amu__ava { margin-left: -6px; }
.amu__ava--tinta { background: var(--nu-ink); color: var(--nu-white); }
.amu__ava--creme { background: var(--nu-sand-2); color: var(--nu-ink); }
.amu__ava--azul { background: var(--nu-blue-pale); color: var(--nu-ink); }

.amu__acao { width: 250px; flex: none; display: flex; flex-direction: column; justify-content: center; gap: 10px; }
.amu__nota { margin: 0; color: var(--nu-gray); font-size: 13.5px; line-height: 1.45; text-align: center; }
.amu__erro { margin: 0; color: var(--nu-red-text); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); line-height: 1.45; text-align: center; }

.amu__pe {
  display: flex; align-items: center; flex-wrap: wrap; gap: 8px 28px; padding: 13px 28px;
  background: var(--nu-page); border-top: 1px solid var(--nu-cream-2); color: var(--nu-gray); font-size: 13.5px;
}
.amu__garantia { display: flex; align-items: center; gap: 8px; color: inherit; text-decoration: none; }
.amu__garantia svg { flex: none; color: var(--nu-green-text); }
a.amu__garantia:hover { color: var(--nu-ink); }
a.amu__garantia:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 3px; border-radius: var(--nu-r-tag-p); }
.amu__so-cel { display: none; }

/* os números: quatro no esboço, três que o produto cumpre hoje */
.amu__faz {
  margin-top: 28px; padding: 30px 2px; border-radius: var(--nu-r-cartao-g); background: var(--nu-white);
  box-shadow: 0 0 0 1px var(--nu-ink-04), 0 12px 32px -18px color-mix(in srgb, var(--nu-navy) 18%, transparent);
}
.amu__faz-h { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.amu__nums { display: flex; }
.amu__num { flex: 1; min-width: 0; padding: 6px 28px; display: flex; flex-direction: column; gap: 10px; }
.amu__num + .amu__num { border-left: 1px solid var(--nu-cream-2); }
.amu__icone {
  display: flex; align-items: center; justify-content: center; flex: none; width: 34px; height: 34px; border-radius: 27%;
  background: var(--nu-blue-on-blue); color: var(--nu-blue);
}
.amu__num-txt { display: flex; flex-direction: column; gap: 10px; }
.amu__num-cab { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
.amu__numero { font-size: 44px; line-height: 1; font-weight: var(--nu-w-display); letter-spacing: -0.04em; }
.amu__rotulo { font-size: 14.5px; font-weight: var(--nu-w-medio); }
.amu__num-d { color: var(--nu-gray); font-size: 14.5px; line-height: 1.45; }

.amu__legal { margin: 20px 0 6px; color: var(--nu-gray); font-size: var(--nu-fs-dense); }

/* o celular (C1Muro_cel): o cartão em coluna, o botão de ponta a ponta e os números em linhas */
@media (max-width: 760px) {
  .amu__topo { padding: 10px 20px 84px; }
  .amu__onde { height: auto; }
  .amu__h1 { margin-top: 12px; font-size: 40px; line-height: 1.02; letter-spacing: -0.04em; }
  .amu__dek { margin-top: 12px; font-size: 15.5px; }
  .amu__brilho--a { right: -130px; top: -170px; width: 380px; height: 320px; }
  .amu__brilho--b { left: -150px; bottom: -170px; width: 340px; height: 280px; }

  .amu__coluna { margin-top: -60px; padding: 0 16px 20px; }
  .amu__corpo { flex-direction: column; gap: 14px; padding: 20px 18px 0; }
  .amu__texto { gap: 14px; }
  .amu__h2 { margin-top: -2px; font-size: 22px; line-height: 1.18; }
  .amu__bancos { font-size: 13.5px; }
  .amu__ava { width: 28px; height: 28px; font-size: 10px; }
  .amu__acao { width: auto; }
  .amu__nota { margin-top: -4px; font-size: var(--nu-fs-dense); line-height: 1.4; }
  .amu__pe { flex-direction: column; align-items: flex-start; gap: 7px; padding: 14px 18px 18px; background: none; border-top: 0; font-size: var(--nu-fs-dense); line-height: 1.4; }
  .amu__garantia svg { width: 15px; height: 15px; }
  .amu__so-pc { display: none; }
  .amu__so-cel { display: inline; }

  .amu__faz { margin-top: 16px; padding: 4px 18px; border-radius: var(--nu-r-cartao-g); }
  .amu__faz-h { position: static; width: auto; height: auto; overflow: visible; clip-path: none; white-space: normal; margin: 14px 0 2px; font-size: 17px; font-weight: var(--nu-w-medio); }
  .amu__nums { flex-direction: column; }
  .amu__num { flex-direction: row; gap: 14px; padding: 16px 0; }
  .amu__num + .amu__num { border-left: 0; border-top: 1px solid var(--nu-cream-2); }
  .amu__num-txt { flex: 1; min-width: 0; gap: 4px; }
  .amu__num-cab { flex-direction: row; align-items: baseline; gap: 8px; margin-top: 0; }
  .amu__numero { font-size: 28px; letter-spacing: -0.035em; }
  .amu__rotulo { color: var(--nu-gray); font-size: 13.5px; }
  .amu__num-d { font-size: var(--nu-fs-sm); line-height: 1.42; }

  .amu__legal { margin: 16px 4px 4px; font-size: 12.5px; line-height: 1.45; }
}
@media (min-width: 761px) and (max-width: 980px) {
  /* tablet: o cartão em coluna, os números em dois por linha não cabem bem: ficam três, mais estreitos */
  .amu__corpo { flex-direction: column; gap: 20px; }
  .amu__acao { width: 100%; max-width: 360px; }
  .amu__nota { text-align: left; }
  .amu__num { padding: 6px 20px; }
  .amu__numero { font-size: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .amu__brilho, .amu__h1, .amu__cartao { animation: none; }
}
</style>
