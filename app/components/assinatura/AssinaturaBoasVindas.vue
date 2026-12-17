<script setup lang="ts">
// A volta do Checkout (/carteira?assinatura=ok; refeita no Q1QuizDepois,
// 07/12/2026). O webhook da Stripe pode chegar alguns segundos depois da
// pessoa, então são três fases:
//  - 'confirmando': o céu cobalto, calmo — "Estamos abrindo a sua carteira."
//    com o brilho enquanto o /me/entitlements é relido
//    (useAssinatura.aguardarConfirmacao);
//  - 'demorando': o webhook não chegou nas tentativas — frase honesta e
//    "Atualizar" (relê de novo);
//  - 'pronta' sem banco: o céu "Seu teste começou, André / Agora, conecte a
//    XP." (o primeiro banco que a pessoa marcou no quiz). O cartão do banco,
//    os passos e a ajuda no WhatsApp são da CarteiraVazia logo abaixo, que
//    sobe por cima do céu (useState 'carteira:boas-vindas-no-topo');
//  - 'pronta' com carteira: uma faixa curta com a data da primeira cobrança e
//    "Entendi".
// Saíram a tela "Sua assinatura começou.", a jornada e a linha que mandava
// rolar até o banco. As props ficam as mesmas (a /carteira não muda).
import type { EntitlementsApi } from '~/types/assinatura'
import { PRECO_MENSAL, dataDaPrimeiraCobranca, dataPorExtenso } from '~/utils/assinatura'
import { bancoComArtigo, primeiroBancoDoQuiz } from '~/utils/quizAssinatura'

const props = defineProps<{ fase: 'confirmando' | 'demorando' | 'pronta'; ent: EntitlementsApi | null; semCarteira?: boolean }>()
const emit = defineEmits<{ (e: 'fechar'): void; (e: 'tentar'): void }>()

const fimDoTeste = computed(() => dataPorExtenso(props.ent?.subscription?.trial_ends_at) ?? dataDaPrimeiraCobranca())
const emTeste = computed(() => (props.ent?.subscription?.status ?? 'trialing') === 'trialing')

const { displayName } = useAuthState()
const primeiroNome = computed(() => (displayName.value ?? '').trim().split(/\s+/)[0] ?? '')

// o primeiro banco do quiz mora no localStorage: só no navegador
const banco = ref<string | null>(null)
onMounted(() => { banco.value = primeiroBancoDoQuiz() })

// o céu está no topo: a CarteiraVazia não repete o título e o cartão sobe por cima
const ceuNoTopo = useState('carteira:boas-vindas-no-topo', () => false)
const comCeu = computed(() => props.fase !== 'pronta' || !!props.semCarteira)
watchEffect(() => { ceuNoTopo.value = props.fase === 'pronta' && !!props.semCarteira })
onBeforeUnmount(() => { ceuNoTopo.value = false })

const chip = computed(() => {
  const quem = primeiroNome.value ? `, ${primeiroNome.value}` : ''
  return emTeste.value ? `Seu teste começou${quem}` : `Sua assinatura está ativa${quem}`
})
</script>

<template>
  <section v-if="comCeu" class="abv" :class="{ 'abv--pronta': fase === 'pronta' }" aria-live="polite">
    <span class="abv__brilho abv__brilho--1" aria-hidden="true" />
    <span class="abv__brilho abv__brilho--2" aria-hidden="true" />
    <div class="abv__miolo">
      <div class="abv__estado">
        <span class="abv__chip">
          <span class="abv__check" aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </span>
          {{ fase === 'pronta' ? chip : 'Cartão recebido' }}
        </span>

        <ChatFigurinha breve :key="fase" :chave="fase === 'pronta' ? 'comemorando' : 'pensando'" :tamanho="76" aria-hidden="true" />
      </div>
      <template v-if="fase === 'pronta'">
        <h1 class="abv__titulo">Agora, conecte {{ banco ? bancoComArtigo(banco) : 'o seu banco' }}.</h1>
        <p class="abv__linha">Open Finance · Só leitura</p>
      </template>
      <template v-else-if="fase === 'confirmando'">
        <h1 class="abv__titulo abv__titulo--brilho">Estamos abrindo a sua carteira.</h1>
        <p class="abv__linha">A confirmação do cartão costuma levar alguns segundos.</p>
      </template>
      <template v-else>
        <h1 class="abv__titulo">A confirmação ainda não chegou.</h1>
        <p class="abv__linha">Costuma levar alguns segundos, e nada foi cobrado agora.</p>
        <NuBotaoSeta class="abv__tentar" variante="creme" tamanho="m" @click="emit('tentar')">Atualizar</NuBotaoSeta>
      </template>
    </div>
  </section>

  <section v-else class="abf" role="status">
    <span class="abf__check" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5L20 7" /></svg>
    </span>
    <span class="abf__texto">
      <strong>{{ emTeste ? 'Seu teste de 3 dias começou.' : 'Sua assinatura está ativa.' }}</strong>
      <span v-if="emTeste">Tudo liberado até {{ fimDoTeste }}. A primeira cobrança, de {{ PRECO_MENSAL }}, é nesse dia, e a gente avisa por e-mail um dia antes. Cancele quando quiser, em Conta.</span>
      <span v-else>Tudo liberado: a carteira, os cenários e a IA.</span>
    </span>
    <button type="button" class="abf__ok" @click="emit('fechar')">Entendi</button>
  </section>
</template>

<style scoped>
/* o céu cobalto do Q1QuizDepois: o título grande e, embaixo, espaço para o cartão subir */
.abv {
  position: relative; overflow: hidden;
  padding: clamp(40px, 5vw, 56px) max(clamp(20px, 5.5vw, 80px), calc((100% - 1240px) / 2)) clamp(64px, 8vw, 96px);
  background: var(--nu-hn-ceu-manha); background-size: 100% 165%; color: var(--nu-white);
  animation: nu-fade var(--nu-dur-entrada) var(--nu-ease-saida) both;
}
.abv--pronta { padding-bottom: 150px; }
.abv__brilho { display: none; position: absolute; border-radius: 50%; pointer-events: none; background: radial-gradient(closest-side, var(--nu-chat-luz-2), transparent); opacity: .8; }
.abv__brilho--1 { right: -140px; top: -240px; width: 700px; height: 520px; }
.abv__brilho--2 { left: -200px; bottom: -260px; width: 600px; height: 440px; opacity: .6; }
.abv__miolo { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; }
.abv__estado { display: flex; align-items: center; gap: 12px; width: 100%; }
.abv__estado :deep(.cfg) { margin-block: -14px; }
.abv__chip { display: inline-flex; align-items: center; gap: 8px; min-height: 32px; overflow-wrap: anywhere; padding: 0 14px 0 6px; border-radius: var(--nu-r-pill); background: var(--nu-white-14); box-shadow: inset 0 0 0 1px var(--nu-white-20); font-size: 15px; font-weight: var(--nu-w-medio); }
.abv__check { display: grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--nu-white); color: var(--nu-blue-deep); }
.abv__titulo { margin: 0; font-family: var(--nu-hn-serifa); font-size: clamp(40px, 5vw, 64px); font-weight: 300; letter-spacing: -.025em; line-height: 1.02; text-wrap: balance; animation: abv-entra 800ms var(--nu-ease-saida) backwards; }
.abv__titulo--brilho {
  background: linear-gradient(100deg, var(--nu-white) 0%, var(--nu-white) 38%, var(--nu-blue-pale) 50%, var(--nu-white) 62%, var(--nu-white) 100%);
  background-size: 250% 100%;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: abv-brilho calc(var(--nu-dur-entrada) * 3.6) var(--nu-ease-cor) 8 both;
}
@keyframes abv-brilho { from { background-position: 100% 0; } to { background-position: 0% 0; } }
@keyframes abv-entra { from { opacity: 0; transform: translateY(10px); } }
.abv__linha { margin: 0; max-width: 680px; color: var(--nu-blue-pale); font-size: clamp(16px, 1.6vw, 20px); font-weight: var(--nu-w-texto); line-height: 1.4; }
.abv__tentar { margin-top: 10px; }

.abf {
  display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
  background: var(--nu-green-bg);
  padding: 16px var(--nu-coluna);
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
.abf__check {
  width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
  background: var(--nu-green); color: var(--nu-white);
  display: inline-flex; align-items: center; justify-content: center;
}
.abf__texto { flex: 1; min-width: min(260px, 100%); display: flex; flex-direction: column; gap: 2px; color: var(--nu-green-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.45; }
.abf__texto strong { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); }
.abf__ok {
  border: none; cursor: pointer; font-family: inherit;
  background: var(--nu-white); color: var(--nu-ink);
  border-radius: var(--nu-r-pill); min-height: 44px; padding: 0 22px; font-size: 15px; font-weight: var(--nu-w-medio);
  box-shadow: inset 0 0 0 1.5px var(--nu-ink); transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.abf__ok:hover { background: var(--nu-row-hover); }
.abf__ok:active { transform: scale(.98); }

@media (max-width: 640px) {
  .abv { padding-top: 24px; }
  .abv__estado :deep(.cfg) { width: 60px; height: 60px; margin-block: -8px; }
  .abv__estado { justify-content: space-between; }
  .abv--pronta { padding-bottom: 96px; }
  .abv__brilho--2 { display: none; }
  .abv__titulo { font-size: 38px; }
}
@media (prefers-reduced-motion: reduce) {
  .abv, .abv__titulo, .abv__titulo--brilho { animation: none; }
  .abv__titulo--brilho { color: var(--nu-white); background: none; }
}
</style>
