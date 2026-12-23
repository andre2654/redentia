<script setup lang="ts">
// "Excluir a conta", o último bloco da Segurança de /conta (23/12/2026). A regra (a palavra, o aviso de cada
// resposta, a ordem depois do 200) mora em utils/excluirConta.ts; aqui é a tela. O que parece estranho é de
// propósito:
//  - a confirmação abre no lugar do botão, sem janela por cima;
//  - o pedido sai pelo publicFetch com o Bearer na mão: no 401 o authFetch limpa a sessão e leva ao /login, e a
//    pessoa perderia a frase e o que estava na tela;
//  - com o pedido no ar o botão fica travado por aria-disabled, não por disabled: desabilitado, ele perderia o
//    foco, e quem usa teclado ou leitor de tela ficaria sem saber onde está.
import { apagarCookiesDeRastreio } from '~/utils/consent'
import {
  APAGADO_COM_A_CONTA, AVISOS_DA_EXCLUSAO, DEVOLUCAO_AO_EXCLUIR, ENTRAR_PARA_EXCLUIR, ESCREVER_PARA_DEVOLUCAO, ESCREVER_PARA_EXCLUIR,
  criarControleExclusao, limparNavegador, linhaDaAssinaturaAoExcluir, palavraConfere, podeTerDevolucao,
  type FalhaDaExclusao,
} from '~/utils/excluirConta'
import { EMAIL_SUPORTE } from '~/utils/json-ld'

const { token, clearSession } = useAuthState()
const { publicFetch } = useApi()
const { ent, carregar } = useAssinatura()
const { abrirConversas } = useChatPainel()

const aberto = ref(false)
const palavra = ref('')
const enviando = ref(false)
const falha = ref<FalhaDaExclusao | null>(null)

const controle = criarControleExclusao({
  estado: { aberto, palavra, enviando, falha },
  pedir: () => publicFetch('/auth/me', { method: 'DELETE', headers: { Authorization: `Bearer ${token.value}` }, retry: 0 }),
  limpar: () => {
    limparNavegador(() => window.localStorage, () => window.sessionStorage)
    apagarCookiesDeRastreio()
  },
  encerrarSessao: clearSession,
  irPara: (caminho) => navigateTo(caminho),
})

const confere = computed(() => palavraConfere(palavra.value))
const assinatura = computed(() => linhaDaAssinaturaAoExcluir(ent.value))
const devolucao = computed(() => podeTerDevolucao(ent.value))
const aviso = computed(() => (falha.value ? AVISOS_DA_EXCLUSAO[falha.value] : null))

// O foco acompanha a troca: abrir leva à confirmação, voltar devolve ao botão que a abriu.
const idTitulo = useId()
const confirmacao = ref<HTMLElement | null>(null)
const botaoAbrir = ref<HTMLElement | null>(null)
async function abrir() {
  controle.abrir()
  void carregar() // a ContaAssinatura já leu o plano; aqui é a garantia de quem chega direto neste bloco
  await nextTick()
  confirmacao.value?.focus({ preventScroll: true })
}
async function voltar() {
  controle.voltar()
  await nextTick()
  botaoAbrir.value?.focus({ preventScroll: true })
}

// O /login manda de volta para /conta quem ainda tem sessão: a vencida sai antes.
function entrarDeNovo() {
  clearSession()
  return navigateTo(ENTRAR_PARA_EXCLUIR)
}
</script>

<template>
  <div id="excluir-conta" class="cxc">
    <h3 class="cxc__titulo">Excluir a conta</h3>

    <template v-if="!aberto">
      <p class="cxc__texto">A exclusão apaga o seu cadastro, a lista de ativos da carteira, as conexões com os bancos e o que você segue. Não dá para desfazer.</p>
      <button ref="botaoAbrir" type="button" class="cxc__botao cxc__abrir" @click="abrir">Excluir a conta</button>
    </template>

    <div v-else ref="confirmacao" class="cxc__painel" role="group" :aria-labelledby="idTitulo" tabindex="-1">
      <h4 :id="idTitulo" class="cxc__sub">O que é apagado</h4>
      <ul class="cxc__lista">
        <li v-for="item in APAGADO_COM_A_CONTA" :key="item">{{ item }}</li>
      </ul>
      <p class="cxc__forte">Não dá para desfazer.</p>
      <p v-if="assinatura" class="cxc__assinatura">{{ assinatura }}</p>
      <p v-if="devolucao" class="cxc__assinatura">{{ DEVOLUCAO_AO_EXCLUIR }} <a class="cxc__email cxc__devolver" :href="ESCREVER_PARA_DEVOLUCAO">{{ EMAIL_SUPORTE }}</a>.</p>
      <p class="cxc__nota">
        As conversas com a IA não saem junto com a conta. Se quiser, apague antes.
        <NuLinkSeta class="cxc__conversas" seta="nenhuma" @click="abrirConversas">Ver as conversas</NuLinkSeta>
      </p>
      <p class="cxc__nota">
        O histórico do valor da carteira também fica guardado, sem o seu nome.
        <NuLinkSeta class="cxc__fica" seta="nenhuma" to="/excluir-conta#o-que-nao-sai-junto">Ver tudo o que não sai junto</NuLinkSeta>
      </p>

      <!-- autocapitalize e autocorrect no form valem para o campo: o teclado do celular já abre em maiúsculas e
           não troca a palavra -->
      <form class="cxc__form" autocapitalize="characters" autocorrect="off" @submit.prevent="controle.confirmar">
        <ContaField v-model="palavra" label="Digite EXCLUIR para confirmar" autocomplete="off" :readonly="enviando" />

        <p v-if="aviso" class="cxc__aviso" role="alert">
          {{ aviso.texto }}
          <template v-if="aviso.saida === 'suporte'"><a class="cxc__email" :href="ESCREVER_PARA_EXCLUIR">{{ EMAIL_SUPORTE }}</a>.</template>
          <NuLinkSeta v-else-if="aviso.saida === 'entrar'" class="cxc__entrar" tom="tinta" @click="entrarDeNovo">Entrar de novo</NuLinkSeta>
        </p>

        <div class="cxc__acoes">
          <button
            type="submit" class="cxc__botao cxc__excluir"
            :disabled="!confere" :aria-disabled="enviando || undefined" :aria-busy="enviando || undefined"
          >
            <span v-if="enviando" class="cxc__pontos" aria-hidden="true"><i /><i /><i /></span>
            {{ enviando ? 'Excluindo a conta' : 'Excluir a conta agora' }}
          </button>
          <button type="button" class="cxc__botao cxc__voltar" :disabled="enviando" @click="voltar">Voltar</button>
        </div>
        <span class="nu-sr" role="status">{{ enviando ? 'Excluindo a conta.' : '' }}</span>
      </form>
    </div>
  </div>
</template>

<style scoped>
/* a âncora do link que chega de fora: compensa o topo e a faixa, como as seções da página (.conta__sec) */
.cxc { scroll-margin-top: 124px; }
.cxc__titulo { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-xl); font-weight: var(--nu-w-forte); letter-spacing: var(--nu-ls-titulo); }
.cxc__texto { margin: 10px 0 18px; max-width: 62ch; color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; text-wrap: pretty; }

/* o cartão branco dentro do painel creme, como o da sessão atual */
.cxc__painel {
  margin-top: 16px; padding: clamp(20px, 2.6vw, 28px); background: var(--nu-white);
  border-radius: var(--nu-r-panel); box-shadow: var(--nu-shadow-branco);
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards;
}
.cxc__sub { margin: 0; color: var(--nu-ink); font-size: var(--nu-fs-lg); font-weight: var(--nu-w-forte); letter-spacing: -.01em; }
.cxc__lista {
  list-style: none; margin: 14px 0 0; padding: 0;
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 24px;
  color: var(--nu-gray-3); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.4;
}
.cxc__lista li { position: relative; padding-left: 20px; text-wrap: pretty; }
.cxc__lista li::before { content: ''; position: absolute; left: 0; top: .66em; width: 10px; height: 2px; border-radius: 1px; background: var(--nu-red); }
.cxc__forte { margin: 20px 0 0; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-forte); line-height: 1.5; }
.cxc__assinatura { margin: 4px 0 0; max-width: 62ch; color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; text-wrap: pretty; }
.cxc__nota { margin: 12px 0 0; max-width: 80ch; color: var(--nu-gray); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.5; }

.cxc__form { display: flex; flex-direction: column; gap: 16px; margin-top: 24px; padding-top: 24px; border-top: 1px solid var(--nu-line-2); }
/* a palavra vale em qualquer caixa; na tela ela aparece como a pessoa leu no rótulo */
.cxc__form :deep(.cfl__input) { text-transform: uppercase; letter-spacing: .04em; }
.cxc__form > :deep(.cfl) { max-width: 360px; }
.cxc__aviso {
  margin: 0; padding: 12px 16px; border-radius: var(--nu-r-chip); background: var(--nu-red-bg); color: var(--nu-red-text);
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.5;
  animation: nu-fade var(--nu-dur-media) var(--nu-ease-saida) backwards;
}
.cxc__email { color: inherit; text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 3px; overflow-wrap: anywhere; }
.cxc__email:hover { color: var(--nu-ink); }

.cxc__acoes { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.cxc__botao {
  display: inline-flex; align-items: center; justify-content: center; gap: 9px; min-height: 48px; padding: 0 22px;
  border: 0; border-radius: var(--nu-r-pill); cursor: pointer; font-family: var(--nu-font); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio);
  transition: background var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cxc__botao:active:not(:disabled, [aria-disabled]) { transform: scale(.98); }
.cxc__abrir { background: var(--nu-white); color: var(--nu-red-text); box-shadow: inset 0 0 0 1.5px var(--nu-line); }
.cxc__abrir:hover { background: var(--nu-red-bg); box-shadow: inset 0 0 0 1.5px var(--nu-red-text); }
.cxc__excluir { background: var(--nu-red); color: var(--nu-white); }
.cxc__excluir:hover { background: var(--nu-red-2); }
.cxc__excluir:disabled { background: var(--nu-cream-2); color: var(--nu-gray); cursor: default; }
.cxc__excluir[aria-disabled] { background: var(--nu-red-2); cursor: default; }
.cxc__voltar { background: none; color: var(--nu-ink); }
.cxc__voltar:hover { background: var(--nu-row-hover); }
.cxc__voltar:disabled { opacity: .45; background: none; cursor: default; }

/* quem espera: os três pontos da marca, no lugar do giro */
.cxc__pontos { display: inline-flex; gap: 3px; flex-shrink: 0; }
.cxc__pontos i { width: 5px; height: 5px; border-radius: 50%; background: currentColor; animation: nu-ponto 1.2s infinite; }
.cxc__pontos i:nth-child(2) { animation-delay: .2s; }
.cxc__pontos i:nth-child(3) { animation-delay: .4s; }

@media (max-width: 860px) { .cxc { scroll-margin-top: 148px; } }
@media (max-width: 620px) {
  .cxc__lista { grid-template-columns: 1fr; }
  .cxc__form > :deep(.cfl) { max-width: none; }
  .cxc__acoes { flex-direction: column; align-items: stretch; }
  .cxc__botao { width: 100%; }
}
@media (prefers-reduced-motion: reduce) { .cxc__painel, .cxc__aviso { animation: none; } }
</style>
