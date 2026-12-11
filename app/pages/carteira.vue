<script setup lang="ts">
// /carteira (PR8; redesenho e plano único em 31/10/2026). A página é um
// wrapper fino: auth, assinatura e SEO. O miolo é o CarteiraContent.
//
// AUTH OBRIGATÓRIA: anônimo → /login?redirect= via middleware inline; token
// morto no fetch (401) → limpa a sessão e volta ao login.
//
// PAGA INTEIRA (dono, 31/10/2026): "para acessar a tela de carteira em si tem
// que ser pago". O snapshot da assinatura (GET /me/entitlements) vem no SSR:
//  - assina (teste, ativa, carência) → a carteira, buscada no SSR como antes;
//  - não assina → AssinaturaMuro (a oferta pura, sem carteira nem de exemplo:
//    veto do dono de 07/12/2026), e a carteira NEM é buscada;
//  - cobrança pendente → o muro leva ao portal (trocar o cartão);
//  - snapshot fora do ar → a carteira (fail-open); se o servidor responder
//    402/403 assinatura_necessaria, vira o muro.
//
// VOLTA DO CHECKOUT (?assinatura=ok): o webhook pode chegar depois da pessoa.
// A tela de boas-vindas fica no lugar enquanto o /me/entitlements é relido
// (até ~20 s); liberou → busca a carteira e mostra a faixa "Seu teste de 3 dias
// começou." em cima dela.
import { voltouDoCheckout } from '~/utils/assinatura'
import { medirNaVercel } from '~/utils/funilVercel'
import type { CarteiraPayload } from '~/types/carteira'

definePageMeta({
  middleware: [
    (to) => {
      const token = useCookie<string | null>('nu:token')
      if (token.value) return
      return navigateTo(`/login?redirect=${encodeURIComponent(to.fullPath)}`, { replace: true })
    },
    // A MOLDURA NOVA (07/12/2026): só a carteira de quem assina abre com o azul
    // (K1Carteira). O layout lê `azul` do meta da rota ANTES
    // de a página montar, então a decisão sai aqui: o snapshot da assinatura e a
    // carteira são buscados na mesma chave do useAsyncData que a página usa
    // (a página reaproveita, sem pedir de novo). O muro, a carteira vazia e a
    // espera da volta do checkout seguem sem o azul (e sem conversa: a Carteira não tem o lançador do canto).
    async (to) => {
      // a volta do checkout tem a tela de boas-vindas no alto: sem o azul
      if (voltouDoCheckout(to.query)) return
      // Depois de um await o Nuxt perde a instância no servidor ("[nuxt]
      // instance unavailable" e a /carteira de quem assina caía em 500 no SSR).
      // A instância é guardada antes e cada composable roda dentro dela.
      const nuxtApp = useNuxtApp()
      const { assinatura, sessaoMorta } = await nuxtApp.runWithContext(() => useAssinaturaDaPagina())
      if (sessaoMorta.value || !assinatura.assinante.value) return
      const carteira = await nuxtApp.runWithContext(() => useCarteira({ immediate: true }))
      const p = carteira.data.value
      const temCarteira = !!p && !p.semAssinatura && !p.unauthenticated && p.hero?.state === 'patrimonio' && !!p.agora && !!p.ativos?.length
      to.meta.azul = temCarteira
    },
  ],
})

const route = useRoute()
const router = useRouter()
const { clearSession } = useAuthState()
const assinatura = useAssinatura()

// estado e hooks ANTES do 1º await (hook registrado depois do await some)
const voltou = voltouDoCheckout(route.query)
const fase = ref<'nenhuma' | 'confirmando' | 'demorando' | 'pronta'>('nenhuma')
let buscarCarteira: (() => Promise<void>) | null = null

async function confirmar() {
  fase.value = 'confirmando'
  const ok = await assinatura.aguardarConfirmacao()
  if (!ok) {
    fase.value = 'demorando'
    return
  }
  await buscarCarteira?.()
  fase.value = 'pronta'
  medirChegada()
}

// a volta da Stripe com a assinatura liberada: o fim do funil no GA4 (uma vez,
// o ?assinatura=ok sai da URL logo na chegada)
function medirChegada() {
  ;(window as any).gtag?.('event', 'assinatura_iniciada', { situacao: assinatura.situacao.value })
  medirNaVercel('assinatura_iniciada', { situacao: assinatura.situacao.value })
}

onMounted(() => {
  if (!voltou) return
  // tira o ?assinatura=ok (e o session_id da Stripe) da URL: F5 não repete a chegada
  const query = { ...route.query }
  delete query.assinatura
  delete query.session_id
  void router.replace({ query, hash: route.hash })
  if (fase.value === 'confirmando') void confirmar()
  else if (fase.value === 'pronta') medirChegada()
})

const { sessaoMorta } = await useAssinaturaDaPagina()
if (sessaoMorta.value) {
  clearSession()
  await navigateTo('/login?redirect=%2Fcarteira', { replace: true })
}

// quem assina já teve a carteira buscada no middleware (a mesma chave 'carteira'): não pede de novo
const carteiraNoMiddleware = useNuxtData<CarteiraPayload>('carteira').data.value != null
const carteira = await useCarteira({ immediate: assinatura.assinante.value && !carteiraNoMiddleware })
buscarCarteira = () => carteira.execute()
const payload = computed(() => carteira.data.value)

// token expirado/revogado no meio do caminho: limpa e volta pro login
// (o Set-Cookie de limpeza sai na própria resposta SSR).
if (payload.value?.unauthenticated) {
  clearSession()
  await navigateTo('/login?redirect=%2Fcarteira', { replace: true })
}
// o servidor barrou por assinatura (gate ligado): marca, sem abrir folha
if (payload.value?.semAssinatura) assinatura.recusado(null)

if (voltou) fase.value = assinatura.assinante.value && payload.value && !payload.value.semAssinatura ? 'pronta' : 'confirmando'

const mostraCarteira = computed(() =>
  assinatura.assinante.value && !!payload.value && !payload.value.semAssinatura && !payload.value.unauthenticated)
const esperando = computed(() => fase.value === 'confirmando' || fase.value === 'demorando')
// assinou e ainda não tem banco: a faixa de boas-vindas aponta o Open Finance
const semCarteira = computed(() => !!payload.value && !(payload.value.groups?.length && payload.value.hero?.patrimonio))

function tentarDeNovo() {
  void confirmar()
}

// Página pessoal: fora do índice (noindex) — o `private, no-store` já vem do
// routeRules do nuxt.config.
usePageSeo({
  title: 'Carteira',
  description: 'Seu patrimônio consolidado pelo Open Finance, testado em 2.000 cenários: posições, proventos, contas e a IA da Aportou.',
  robots: 'noindex, nofollow',
})
</script>

<template>
  <div>
    <AssinaturaBoasVindas
      v-if="fase !== 'nenhuma'"
      :fase="fase"
      :ent="assinatura.ent.value"
      :sem-carteira="semCarteira"
      @fechar="fase = 'nenhuma'"
      @tentar="tentarDeNovo"
    />
    <template v-if="!esperando">
      <CarteiraContent
        v-if="mostraCarteira && payload"
        :payload="payload"
        @connected="carteira.refresh()"
      />
      <AssinaturaMuro v-else-if="!assinatura.assinante.value" :pendente="assinatura.situacao.value === 'pendente'" />
    </template>
  </div>
</template>
