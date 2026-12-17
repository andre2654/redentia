<script setup lang="ts">
// /conectar/<token>: conectar ou reconectar um banco por link, direto do WhatsApp (08/12/2026,
// _design-aportou/link-de-conexao/CONTRATO.md). A pessoa tocou o botão na conversa, no celular, sem
// estar logada: a tela é de uma ação só. A marca, um título, uma frase, um botão azul que abre o widget
// do banco, e o pé com a linha de segurança. Sem lateral, sem rodapé, sem menu, sem o lançador da
// conversa, sem preço (layout: false, como o /login).
//
// Os estados: carregando (esqueleto), pronto (conectar ou reconectar), abrindo (o widget aberto e o
// registro), sucesso, vencido, sem assinatura e indisponível. Fechar o widget sem concluir volta ao
// começo, sem bronca. A volta do banco (a Malvo devolve a pessoa a este endereço com ?itemId=&status=)
// conclui sozinha. A lógica mora em composables/useConexaoPorLink.ts; os textos, em utils/conexaoPorLink.ts.
//
// O /dev/conectar monta esta página com um estado de exemplo (`provide('conectar:exemplo')`), sem
// backend e sem widget. Fora de cache e sem Referer (nuxt.config, '/conectar/**').
//
// Visual (13/12/2026, a volta ao site de 07/12): a casca do /login de então (LoginMinimo: o creme, a
// marca do topo, a coluna no meio e o pé de legenda), com a tela num cartão branco de raio 24 e a sombra
// de cartão de sempre. Os textos, os estados e a lógica são os do #234.
import { INSTITUICOES, iniciaisDe, type Instituicao } from '~/content/instituicoes'
import { WHATSAPP_DA_APORTOU } from '~/utils/converse'
import { textoDoLink, textoDoSucesso, voltarAoWhatsapp, type EstadoDeDev } from '~/utils/conexaoPorLink'

definePageMeta({ layout: false, rodape: false })

const route = useRoute()
const exemplo = inject<{ estado: EstadoDeDev } | null>('conectar:exemplo', null)
const token = computed(() => (typeof route.params.token === 'string' ? route.params.token : ''))
const { estado, link, frase, etapa, modo, instituicaoFinal, preparar, abrir, tentarDeNovo } = useConexaoPorLink(token, exemplo)

const whatsapp = voltarAoWhatsapp(WHATSAPP_DA_APORTOU)
const texto = computed(() => textoDoLink(link.value ?? { modo: 'conectar', instituicao: null, primeiro_nome: null }))
const sucesso = computed(() => textoDoSucesso(modo.value, instituicaoFinal.value))

// o logo: o SVG do site quando o banco é conhecido (não depende de host de fora); senão o do backend; senão as iniciais
const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
const nomeDoBanco = computed(() => (estado.value === 'sucesso' ? instituicaoFinal.value : link.value?.instituicao) ?? null)
const local = computed<Instituicao | null>(() => {
  const n = nomeDoBanco.value ? semAcento(nomeDoBanco.value) : ''
  if (!n) return null
  return INSTITUICOES.find((i) => semAcento(i.name) === n || i.slug === n || i.alias?.includes(n)) ?? null
})
const logoFalhou = ref(false)
watch(() => link.value?.logo, () => { logoFalhou.value = false })
const logoDeFora = computed(() => (!local.value?.logo && link.value?.logo && !logoFalhou.value ? link.value.logo : null))

const rotuloDoBotao = computed(() => {
  if (estado.value !== 'abrindo') return texto.value.botao
  return etapa.value === 'registrando' ? 'Guardando a conexão' : 'Abrindo o banco'
})
const linhaDeEspera = computed(() => (etapa.value === 'registrando'
  ? 'O banco autorizou. Falta um instante.'
  : 'A conexão segura abre por cima desta página.'))

/** O que o leitor de tela ouve quando a tela troca. */
const anuncio = computed(() => {
  if (estado.value === 'sucesso') return sucesso.value.titulo
  if (estado.value === 'vencido') return 'Este link venceu.'
  if (estado.value === 'abrindo') return linhaDeEspera.value
  return ''
})

usePageSeo({
  title: 'Conectar o seu banco',
  description: `Conecte ou reconecte o seu banco à ${MARCA.nome} pelo Open Finance. Só leitura.`,
  path: '/conectar',
  robots: 'noindex, nofollow',
})
useHead({ titleTemplate: null, meta: [{ name: 'referrer', content: 'no-referrer' }] })
</script>

<template>
  <div class="cpl">
    <header class="cpl__topo">
      <NuTopoMarca :tamanho="36" />
    </header>

    <main class="cpl__miolo">
      <Transition name="cpl-troca" mode="out-in">
        <!-- carregando: o esqueleto na forma da tela pronta -->
        <section v-if="estado === 'carregando'" key="carregando" class="cpl__tela" aria-busy="true" aria-label="Abrindo o link">
          <NuSkeleton variant="circle" width="64px" height="64px" />
          <div class="cpl__textos">
            <NuSkeleton width="78%" height="36px" radius="chip" />
            <NuSkeleton width="100%" height="17px" radius="chip" />
            <NuSkeleton width="92%" height="17px" radius="chip" />
            <NuSkeleton width="60%" height="17px" radius="chip" />
          </div>
          <NuSkeleton width="100%" height="56px" radius="pill" />
        </section>

        <!-- pronto e abrindo: a mesma tela; abrindo, o botão espera e a linha de baixo diz o que acontece -->
        <section v-else-if="estado === 'pronto' || estado === 'abrindo'" key="pronto" class="cpl__tela">
          <span class="cpl__marca-banco" aria-hidden="true">
            <ClienteInstLogo v-if="local" :inst="local" :size="64" />
            <img v-else-if="logoDeFora" :src="logoDeFora" alt="" width="64" height="64" class="cpl__logo-img" @error="logoFalhou = true">
            <span v-else-if="nomeDoBanco" class="cpl__iniciais">{{ iniciaisDe(nomeDoBanco) }}</span>
            <svg v-else class="cpl__icone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18M5 21V10M19 21V10M9 21v-7M15 21v-7M2.5 10 12 4l9.5 6" /></svg>
          </span>
          <div class="cpl__textos">
            <h1 class="cpl__titulo">{{ texto.titulo }}</h1>
            <p class="cpl__frase">{{ texto.frase }}</p>
          </div>
          <div class="cpl__acao" @pointerenter="preparar" @focusin="preparar">
            <NuBotaoSeta largo :loading="estado === 'abrindo'" @click="abrir">{{ rotuloDoBotao }}</NuBotaoSeta>
            <p class="cpl__espera" :class="{ 'cpl__espera--on': estado === 'abrindo' }" aria-hidden="true">{{ linhaDeEspera }}</p>
          </div>
        </section>

        <section v-else-if="estado === 'sucesso'" key="sucesso" class="cpl__tela">
          <span class="cpl__selo cpl__selo--ok" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path class="cpl__check" d="M5 12.5 10 17.5 19 7.5" /></svg>
          </span>
          <div class="cpl__textos">
            <h1 class="cpl__titulo">{{ sucesso.titulo }}</h1>
            <p class="cpl__frase">{{ sucesso.frase }}</p>
          </div>
          <div class="cpl__acao">
            <NuBotaoSeta largo :href="whatsapp">Voltar ao WhatsApp</NuBotaoSeta>
            <p class="cpl__espera" aria-hidden="true" />
          </div>
        </section>

        <section v-else-if="estado === 'vencido'" key="vencido" class="cpl__tela">
          <span class="cpl__selo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
          </span>
          <div class="cpl__textos">
            <h1 class="cpl__titulo">Este link venceu.</h1>
            <p class="cpl__frase">{{ frase }}</p>
          </div>
          <div class="cpl__acao">
            <NuBotaoSeta largo :href="whatsapp">Voltar ao WhatsApp</NuBotaoSeta>
            <p class="cpl__espera" aria-hidden="true" />
          </div>
        </section>

        <section v-else-if="estado === 'sem-assinatura'" key="sem-assinatura" class="cpl__tela">
          <span class="cpl__selo" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
          </span>
          <div class="cpl__textos">
            <h1 class="cpl__titulo">A sua assinatura não está ativa.</h1>
            <p class="cpl__frase">{{ frase }}</p>
          </div>
          <div class="cpl__acao">
            <NuBotaoSeta largo :href="whatsapp">Voltar ao WhatsApp</NuBotaoSeta>
            <p class="cpl__espera" aria-hidden="true" />
          </div>
        </section>

        <section v-else key="indisponivel" class="cpl__tela">
          <span class="cpl__selo cpl__selo--atencao" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.8v5M12 16.2h.01" /></svg>
          </span>
          <div class="cpl__textos">
            <h1 class="cpl__titulo">Não deu para abrir agora.</h1>
            <p class="cpl__frase">{{ frase }}</p>
          </div>
          <div class="cpl__acao">
            <NuBotaoSeta largo @click="tentarDeNovo">Tentar de novo</NuBotaoSeta>
            <a :href="whatsapp" class="cpl__link">Voltar ao WhatsApp</a>
          </div>
        </section>
      </Transition>
      <p class="cpl__sr" aria-live="polite">{{ anuncio }}</p>
    </main>

    <p class="cpl__pe">
      <span class="cpl__seguro">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
        Open Finance, regulado pelo Banco Central. A sua senha fica no banco.
      </span>
    </p>
  </div>
</template>

<style scoped>
/* A casca do /login, sem o painel: o creme, a marca no alto, uma coluna de 480 no meio e o pé de legenda. No
   computador a coluna mora num cartão branco; no celular (de onde a pessoa vem, no navegador do
   WhatsApp) o cartão se desfaz e a coluna fica sobre o creme. */
.cpl {
  min-height: 100vh; min-height: 100dvh; box-sizing: border-box; display: flex; flex-direction: column; align-items: center;
  padding: max(20px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
  background: var(--nu-page); color: var(--nu-ink); font-size: 16px; line-height: 1.5;
}
.cpl__topo { width: 100%; max-width: 480px; min-height: 44px; display: flex; align-items: center; justify-content: center; }
.cpl__topo :deep(.ntm) { padding-left: 0; margin-left: 0; }
.cpl__miolo { width: 100%; max-width: 480px; margin: auto 0; padding: 32px 0; }

.cpl__tela {
  box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 28px; text-align: center;
  padding: 44px 40px 26px; border-radius: 24px; background: var(--nu-white); box-shadow: var(--nu-shadow-card);
}
.cpl__textos { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.cpl__titulo { margin: 0; font-size: 36px; font-weight: var(--nu-w-display); line-height: 1.05; letter-spacing: var(--nu-ls-display); text-wrap: balance; }
.cpl__frase { margin: 0; max-width: 36ch; color: var(--nu-gray-3); font-size: 17px; font-weight: var(--nu-w-texto); letter-spacing: var(--nu-ls-texto); line-height: 1.5; text-wrap: pretty; }
.cpl__acao { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 14px; }
.cpl__acao :deep(.nbs) { width: 100%; }

/* a linha de baixo do botão: ocupa o lugar sempre (nada pula quando o botão começa a esperar) */
.cpl__espera { margin: 0; min-height: 20px; color: var(--nu-gray); font-size: 14px; font-weight: var(--nu-w-texto); line-height: 1.45; opacity: 0; transition: opacity var(--nu-dur-media) var(--nu-ease-saida); }
.cpl__espera--on { opacity: 1; }
.cpl__link {
  display: inline-flex; align-items: center; min-height: 44px; color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio);
  text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px;
}
.cpl__link:hover { color: var(--nu-blue-text); }
.cpl__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

/* o banco: 64px, redondo, com o fio de sempre */
.cpl__marca-banco {
  display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; overflow: hidden; flex: none;
  background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-line-2), var(--nu-shadow-card);
}
.cpl__marca-banco :deep(.cil) { border: 0; border-radius: 50% !important; }
.cpl__logo-img { width: 100%; height: 100%; object-fit: cover; }
.cpl__iniciais { color: var(--nu-gray-2); font-size: 20px; font-weight: var(--nu-w-medio); }
.cpl__icone { width: 28px; height: 28px; color: var(--nu-blue); }

/* o selo dos outros estados: o círculo creme com o traço; o sucesso em verde, a atenção em âmbar */
.cpl__selo { display: grid; place-items: center; width: 64px; height: 64px; border-radius: 50%; background: var(--nu-band); color: var(--nu-gray-3); flex: none; }
.cpl__selo svg { width: 28px; height: 28px; }
.cpl__selo--ok { background: var(--nu-green-bg); color: var(--nu-green-text); }
.cpl__selo--atencao { background: var(--nu-amber-bg); color: var(--nu-ink); }
.cpl__check { stroke-dasharray: 22; stroke-dashoffset: 22; animation: cpl-traco 520ms var(--nu-ease-saida) 180ms forwards; }
@keyframes cpl-traco { to { stroke-dashoffset: 0; } }

.cpl__pe { width: 100%; max-width: 480px; margin: 0; display: flex; justify-content: center; text-align: center; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-texto); line-height: 1.45; }
.cpl__seguro { display: inline-flex; align-items: flex-start; justify-content: center; gap: 6px; }
.cpl__seguro svg { flex: none; margin-top: 3px; }

/* a troca de estado: o novo sobe um pouco e acende (só transform e opacity) */
.cpl-troca-enter-active { transition: opacity var(--nu-dur-lenta) var(--nu-ease-saida), transform var(--nu-dur-lenta) var(--nu-ease-saida); }
.cpl-troca-leave-active { transition: opacity 140ms var(--nu-ease-cor); }
.cpl-troca-enter-from { opacity: 0; transform: translateY(8px); }
.cpl-troca-leave-to { opacity: 0; }

/* celular: o cartão se desfaz; a coluna encosta à esquerda, como uma folha do iPhone */
@media (max-width: 640px) {
  .cpl__topo { justify-content: flex-start; }
  .cpl__miolo { margin: 0; padding: 40px 0 32px; flex: 1; display: flex; flex-direction: column; }
  .cpl__tela { flex: 1; align-items: flex-start; text-align: left; gap: 24px; padding: 0; background: none; box-shadow: none; border-radius: 0; }
  .cpl__textos { align-items: flex-start; }
  .cpl__titulo { font-size: 34px; }
  .cpl__frase { max-width: none; }
  /* o botão desce para perto do polegar */
  .cpl__acao { margin-top: auto; }
  /* sobre o creme o círculo creme some: o neutro vira branco com o fio */
  .cpl__selo:not(.cpl__selo--ok):not(.cpl__selo--atencao) { background: var(--nu-white); box-shadow: 0 0 0 1px var(--nu-line-2); }
  .cpl__pe { margin-top: 24px; }
  .cpl__pe { justify-content: flex-start; text-align: left; }
  .cpl__seguro { justify-content: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .cpl-troca-enter-active { transition: opacity 120ms linear; }
  .cpl-troca-enter-from { transform: none; }
  .cpl__check { animation: none; stroke-dashoffset: 0; }
}
</style>
