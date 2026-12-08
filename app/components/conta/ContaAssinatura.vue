<script setup lang="ts">
// Seção Assinatura de /conta (31/10/2026): o estado do plano único (teste
// grátis, ativa, pagamento pendente, cancelada), a data que importa (fim do
// teste ou próxima cobrança) e "Gerenciar assinatura", que abre o portal da
// Stripe (cartão, faturas, cancelamento). Sem assinatura, o botão do teste.
// Client-side no mount (a /conta já é atrás de login); carregando →
// esqueleto; falhou → frase com "Tentar de novo".
//
// A identidade nova (07/12/2026): o cartão branco, a pílula do selo e o botão
// do canvas. Regra do dono: preço e "dias grátis" só no resultado do quiz e no
// /assinar. Quem não assina lê o que a assinatura faz, sem preço, e o convite é
// o mesmo da lateral ("Conectar meus bancos" → /carteira, o muro com a oferta).
// Quem assina continua lendo a própria cobrança (a data e o valor): é extrato,
// não convite. O nome do plano sai sem o preço (a linha de baixo já diz).
import { resumoDaAssinatura } from '~/utils/assinatura'

const assinatura = useAssinatura()
const { ent, carregado, abrindoPortal, erroPortal, gerenciar } = assinatura
const falhou = ref(false)

async function carregar() {
  falhou.value = false
  const e = await assinatura.carregar(true)
  falhou.value = !e
}
onMounted(carregar)

const semAssinatura = computed(() => assinatura.situacao.value === 'sem')
const resumo = computed(() => {
  const r = resumoDaAssinatura(ent.value)
  // sem assinatura, o resumo da util traz o preço e os dias grátis: aqui não
  return semAssinatura.value
    ? { ...r, linha: 'A assinatura junta os seus bancos numa carteira só e avisa quando algo nela pede a sua atenção.' }
    : r
})
// a cobrança que não passou é o que a pessoa precisa resolver: o botão sobe para o carvão
const urgente = computed(() => resumo.value.tom === 'ambar')
</script>

<template>
  <ContaSection title="Assinatura" :subtitle="semAssinatura ? 'O que muda quando você assina.' : 'Quando é a próxima cobrança e onde trocar o cartão.'">
    <div v-if="!carregado" class="cas__esq" aria-busy="true">
      <NuSkeleton width="200px" height="26px" radius="pill" />
      <NuSkeleton width="min(420px, 90%)" height="18px" radius="chip" />
      <NuSkeleton width="210px" height="48px" radius="pill" />
    </div>

    <div v-else-if="falhou" class="cas__erro" role="status">
      <p>Não conseguimos ler a sua assinatura agora.</p>
      <NuBotaoSeta variante="contorno" tamanho="m" sem-seta @click="carregar">Tentar de novo</NuBotaoSeta>
    </div>

    <div v-else class="cas">
      <div class="cas__linha">
        <span class="cas__plano">Aportou</span>
        <NuSelo :tom="resumo.tom">{{ resumo.selo }}</NuSelo>
      </div>
      <p class="cas__texto">{{ resumo.linha }}</p>

      <div class="cas__acoes">
        <NuBotaoSeta
          v-if="resumo.gerenciavel"
          :variante="urgente ? 'carvao' : 'contorno'"
          tamanho="m"
          :loading="abrindoPortal"
          @click="gerenciar"
        >
          {{ abrindoPortal ? 'Abrindo o portal' : urgente ? 'Atualizar o cartão' : 'Gerenciar assinatura' }}
        </NuBotaoSeta>
        <NuBotaoSeta v-else-if="semAssinatura" to="/carteira" variante="carvao" tamanho="m">Conectar meus bancos</NuBotaoSeta>
        <NuLinkSeta v-if="!semAssinatura" to="/carteira" class="cas__link">Abrir a carteira</NuLinkSeta>
      </div>
      <p v-if="erroPortal" class="cas__erro-txt" role="alert">{{ erroPortal }}</p>
      <p v-if="resumo.gerenciavel" class="cas__nota">
        O portal é da Stripe, que guarda o cartão. A Aportou nunca vê o número dele.
      </p>
    </div>
  </ContaSection>
</template>

<style scoped>
.cas__esq { display: flex; flex-direction: column; gap: 14px; }
.cas { animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards; }
.cas__linha { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

.cas__plano { color: var(--nu-ink); font-size: var(--nu-fs-cartao); font-weight: var(--nu-w-medio); letter-spacing: -0.01em; }
.cas__texto { margin: 10px 0 0; max-width: 560px; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); line-height: 1.5; font-variant-numeric: tabular-nums; }
.cas__acoes { display: flex; align-items: center; gap: 12px 24px; flex-wrap: wrap; margin-top: 20px; }
.cas__link { font-size: 15px; }
.cas__erro p { margin: 0 0 14px; color: var(--nu-gray-3); font-size: 15px; font-weight: var(--nu-w-texto); }
.cas__erro-txt { margin: 12px 0 0; color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); }
.cas__nota { margin: 16px 0 0; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }
@media (prefers-reduced-motion: reduce) {
  .cas { animation: none; }
}
</style>
