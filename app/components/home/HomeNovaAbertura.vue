<script setup lang="ts">
import { linkDaPrimeiraCarteira, WHATSAPP_DA_APORTOU } from '~/utils/converse'
import { CONVERSAS } from '~/content/home/conversas'
import { BANCOS_DA_FAIXA, DESTINO_CONECTAR } from '~/content/home/exemplo'
import { lembrarAssunto, assuntoDaVisita } from '~/utils/jornadaAportou'
import { medirNaVercel } from '~/utils/funilVercel'

const temas = ['queda', 'proventos', 'indo'] as const
const assunto = ref<typeof temas[number]>('queda')
const { whatsapp: exemplo, estado, consultar, primeiraLeitura } = usePreviaWhatsApp(assunto)
const whatsapp = computed(() => exemplo.value || (primeiraLeitura.value ? linkDaPrimeiraCarteira() : null) || (estado.value === 'indisponivel' ? voltarAoWhatsapp(WHATSAPP_DA_APORTOU) : null))
const linkExemplo = ref<HTMLAnchorElement>()
const avisoCanal = ref<HTMLElement>()
async function prepararExemplo(event: MouseEvent) {
  if (estado.value === 'consultando') return
  const botao = event.currentTarget
  await consultar()
  if (document.activeElement === botao || document.activeElement === document.body) {
    await nextTick()
    linkExemplo.value?.focus({ preventScroll: true })
    avisoCanal.value?.scrollIntoView({ block: 'nearest' })
  }
}
const { variante } = useTesteAportou('home')
onMounted(() => {
  const escolha = assuntoDaVisita()
  if (escolha === 'proventos' || escolha === 'indo') assunto.value = escolha
})
function demonstrar(tema: typeof temas[number]) {
  assunto.value = tema
  lembrarAssunto(tema)
  medirNaVercel('whatsapp_exemplo', { origem: 'home', gesto: tema })
}
</script>

<template>
  <div>
    <header class="hn-col hab">
      <div class="hab__texto">
        <h1 class="hn-se hab__titulo">
          <template v-if="variante === 'pergunta'">Por que minha carteira caiu hoje?</template>
          <template v-else><span class="hab__pergunta">Sua carteira é boa?</span><br>Testamos em 2.000 cenários</template>
        </h1>
        <p v-if="variante === 'pergunta'" class="hab__apoio">Veja no <strong>WhatsApp</strong> quanto cada ativo pesou.</p>
        <p v-else class="hab__apoio">Entenda altas e quedas no <strong>WhatsApp</strong>.</p>
        <div class="hab__botoes">
          <NuxtLink class="hn-bt hn-bt--tinta" :to="DESTINO_CONECTAR">
            {{ variante === 'perguntas' ? 'Começar pelas 3 perguntas' : variante === 'como' ? 'Ver como funciona' : 'Conectar minha carteira' }}
            <HomeNovaSeta />
          </NuxtLink>
          <a class="hab__ver" href="#cenarios">Ver os cenários ↓</a>
        </div>
      </div>
      <div id="conversa" class="hab__palco">
        <HomeNovaFilme />
        <ConversaAportou :assunto="assunto" compacta>
          <div class="hab__temas" role="group" aria-label="Escolha uma conversa de exemplo">
            <button v-for="tema in temas" :key="tema" type="button" :aria-pressed="assunto === tema"
              @click="demonstrar(tema)">
              {{ CONVERSAS[tema].tema }}
            </button>
          </div>
        </ConversaAportou>
        <div class="hab__canal" data-acao-whatsapp>
          <button v-if="!whatsapp" class="hab__abrir" type="button" :aria-disabled="estado === 'consultando'" @click="prepararExemplo">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 11.5a9 9 0 0 1-13.5 7.8L3 21l1.4-4.9A9 9 0 1 1 21 11.5Z" /><path d="M8.5 10H15m-6.5 4H13" />
            </svg>
            {{ estado === 'consultando' ? 'Verificando o canal…' : 'Testar no WhatsApp' }}
          </button>
          <a v-else-if="whatsapp" ref="linkExemplo" class="hab__abrir" :href="whatsapp" target="_blank" rel="noopener noreferrer"
            @click="lembrarAssunto(assunto); medirNaVercel('whatsapp_abrir', { origem: 'home', gesto: assunto })">{{ primeiraLeitura ? 'Conferir no WhatsApp' : 'Abrir o WhatsApp' }} ↗</a>
          <div ref="avisoCanal" role="status" class="hab__status">
            <p v-if="estado === 'pronto'">Envie a pergunta para receber o exemplo.</p>
            <p v-else-if="primeiraLeitura">Confira o peso do maior investimento com dois valores, sem cadastro. A mensagem também pede avisos. Você pode editá-la antes de enviar.</p>
            <p v-else-if="estado === 'indisponivel'">Fale direto com a Aportou.</p>
          </div>
        </div>
      </div>
    </header>
    <section class="hn-col hab__bancos" aria-label="Bancos e corretoras">
      <p class="hab__bancos-frase">Mais de 100 bancos e corretoras</p>
      <ul class="hab__bancos-grade">
        <li v-for="b in BANCOS_DA_FAIXA" :key="b.nome">
          <span class="hn-banco hn-banco--28"><img :src="b.logo" alt="" width="28" height="28" loading="lazy" decoding="async"></span>{{ b.nome }}
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.hab { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(24px, 4vw, 64px); align-items: center; padding-block: clamp(28px, 4vw, 56px); }
.hab__texto { min-width: 0; }
.hab__titulo { font-size: clamp(46px, 5.25vw, 76px); line-height: 1.01; text-wrap: balance; }
.hab__pergunta { color: var(--nu-hn-cinza); }
.hab .hab__apoio { margin: 24px 0; max-width: 470px; font-size: 19px; color: var(--nu-hn-cinza-2); line-height: 1.45; }
.hab__apoio strong { color: var(--nu-hn-tinta); font-weight: 600; }
.hab__botoes { display: flex; flex-wrap: wrap; gap: 8px 20px; align-items: center; margin-bottom: 0; }
.hab__ver, .hab__abrir { display: inline-flex; align-items: center; min-height: 44px; text-decoration: none; font-size: 15px; font-weight: 500; color: var(--nu-hn-tinta); }
.hab__ver:hover, .hab__abrir:hover { text-decoration: underline; text-underline-offset: 4px; }
.hab__palco { scroll-margin-top: 90px; display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 0; overflow: hidden; width: min(100%, 550px); justify-self: center; background: var(--nu-hn-tinta); border-radius: 16px; }
.hab__palco :deep(.cap) { border-radius: 0; box-shadow: none; }
.hab__status { max-width: 385px; text-align: center; color: var(--nu-hn-branco); font-size: 14px; line-height: 1.4; }
.hab__status p { padding: 4px 0 12px; }
.hab__canal { width: 100%; }
.hab__abrir { justify-content: center; width: 100%; gap: 8px; cursor: pointer; border: none; background: transparent; font-family: inherit; margin: 3px 0; color: var(--nu-hn-branco); }
.hab__abrir:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
.hab__temas { display: flex; padding: 0 12px 12px; gap: 6px; }
.hab__temas button { flex: 1 1 auto; cursor: pointer; padding: 0 10px; min-height: 44px; border-radius: 8px; border: 1px solid var(--nu-hn-fio-2); font: 500 14px var(--nu-font); color: var(--nu-hn-tinta); background: var(--nu-hn-branco); }
.hab__temas button:hover { border-color: var(--nu-hn-tinta); }
.hab__temas button[aria-pressed=true] { color: var(--nu-hn-branco); background: var(--nu-hn-tinta); }
.hab__temas button:focus-visible { outline: 2px solid var(--nu-hn-azul); outline-offset: 2px; }
@media (max-width: 850px) {
  .hab { grid-template-columns: minmax(0, 1fr); text-align: center; gap: 22px; }
  .hab__titulo { font-size: clamp(34px, 10.6vw, 56px); }
  .hab .hab__apoio { font-size: 17px; margin: 16px auto; }
  .hab__botoes { justify-content: center; }
  .hab__palco { width: min(calc(100% + 16px), 500px); margin-inline: -8px; }
  .hab__abrir { margin-top: 2px; }
}
@media (max-width: 460px) {
  .hab__botoes { gap: 2px 12px; }
  .hab__botoes .hn-bt { font-size: 14px; padding-inline: 12px; }
  .hab__ver { font-size: 14px; }
  .hab__temas { padding: 0 10px 12px; gap: 4px; }
  .hab__temas button { padding: 0 6px; font-size: 13px; }
}
@media (max-width: 480px) and (max-height: 880px) {
  .hab { padding-top: 18px; gap: 14px; }
  .hab .hab__apoio { margin-block: 12px; font-size: 16px; }
  .hab__titulo { font-size: clamp(31px, 9.3vw, 40px); }
  .hab__palco :deep(.cap__falas) { padding-block: 6px; gap: 5px; }
  .hab__palco :deep(.cap__fim .cfg) { width: 40px; }
  .hab__temas { padding-bottom: 6px; }
  .hab__palco :deep(.cap__topo) { padding-block: 8px; }
}
@media (max-width: 340px) and (max-height: 700px) {
  .hab .hab__apoio { margin-block: 8px; font-size: 15px; }
  .hab { padding-top: 12px; gap: 10px; }
}
@media (max-width: 365px) {
  .hab .hab__apoio { font-size: 15px; }
  .hab__botoes { gap: 6px; }
  .hab__botoes .hn-bt { padding-inline: 8px; font-size: 13px; }
  .hab__botoes .hn-bt :deep(svg) { display: none; }
  .hab__ver { font-size: 13px; }
  .hab__palco :deep(.cap__falas) { padding-block: 8px 6px; gap: 6px; }
  .hab__palco :deep(.cap__topo) { padding-block: 6px; }
  .hab__palco :deep(.cap__resposta), .hab__palco :deep(.cap__pergunta) { padding: 7px 9px; font-size: 14px; }
}
.hab__bancos { margin-top: 12px; }
.hab__bancos-frase { color: var(--nu-hn-cinza); font-size: 15px; text-align: center; }
.hab__bancos-grade { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); margin: 20px 0 0; padding: 0; border-radius: 14px; box-shadow: inset 0 0 0 1px var(--nu-hn-fio); list-style: none; overflow: hidden; }
.hab__bancos-grade li { display: flex; align-items: center; justify-content: center; gap: 10px; height: 84px; box-shadow: 1px 0 0 var(--nu-hn-fio), 0 1px 0 var(--nu-hn-fio); color: var(--nu-hn-cinza-2); font-size: 15px; }

@media (max-width: 900px) {
  .hab__bancos-grade { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
</style>
