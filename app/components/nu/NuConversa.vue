<script setup lang="ts">
/**
 * NuConversa: a caixa de conversa nova (T5Conversa, n_T5chat, 07/12/2026).
 * Substitui a barra flutuante (ChatBarra): mora DENTRO da página, onde a página
 * a põe. Um campo centrado e mais estreito, com o texto em cima e, embaixo,
 * anexar, o seletor de contexto ("Minha carteira" só para quem assina),
 * "Continuar no WhatsApp" e o enviar, que acende com texto e vira parar
 * enquanto a resposta chega. Embaixo da caixa, as sugestões com a logo do ativo.
 *
 *   <NuAzul …/>
 *   <NuConversa encaixada />                                  (Início: encaixada na borda de baixo do azul)
 *   <NuConversa variante="linha" :contexto="{ rotulo: 'Este ranking', icone: 'rankings' }"
 *               :exemplos="['Pergunte sobre este ranking', 'DY alto é sempre bom?']" />   (R1Rankings)
 *
 * Props
 *   variante    caixa (padrão: duas linhas, 820px no máximo) | linha (uma linha só, 56px, ocupa a largura)
 *   encaixada   sobe sobre a borda de baixo do NuAzul (o NuAzul reserva o pé com `encaixe`)
 *   largura     a largura máxima da caixa em px (padrão 820; o T5 pede de 616 a 768 nas telas sem azul)
 *   contexto    o que a página oferece no seletor: { rotulo, icone?, ticker?, chat? }. `chat` é o
 *               pedaço (ContextoDoChat) que vai junto da pergunta quando ele está escolhido
 *   placeholder o texto do campo vazio (padrão: "Pergunte sobre o seu dinheiro" para quem
 *               assina, "Pergunte à Aportou" para os outros)
 *   exemplos    frases que trocam sozinhas no campo vazio (o cv-swap do quadro); a 1ª é a de repouso
 *   sugestoes   { texto, ticker?, icone? }[] embaixo (caixa) ou ao lado (linha); false tira.
 *               Padrão: as da rota (sugestoesDaRota), com a logo do ativo quando há ticker
 *   whatsapp    mostra o "Continuar no WhatsApp" (padrão true)
 *   valor       o texto do campo (v-model:valor). Sem v-model, :valor só põe um texto
 *               inicial; com v-model a página acompanha o que a pessoa escreve (a
 *               preço teto escreve a pergunta do resultado depois de montar)
 *   sugestoesNoCelular  pilha (uma por linha, A1Ativo_cel, ZPrecoTeto_cel) | fileira
 *               (uma linha que rola, ZHomeLogada_cel, D1Dividendos_cel). Padrão: fileira
 *               na encaixada, pilha no resto
 *
 * Enviar segue o contrato do chat (useChatPainel.perguntar): sem conta, a folha
 * de conta com a pergunta guardada; conta sem assinatura, o quiz (ChatPainel);
 * quem assina, o painel abre e manda. O "+" abre o painel para anexar um pedaço
 * da página (o cursor mágico do ChatSeletor): o chat ainda não recebe arquivo.
 */
import type { ContextoDoChat } from '~/composables/useChatPainel'
import { estadoDoEnviar, mensagemParaOWhatsapp, siglaDaInstituicao, type IconeDaMoldura } from '~/utils/moldura'
import { linkDoWhatsapp } from '~/utils/converse'
import { sugestoesDaRota, tickerDaRota } from '~/utils/chat-painel'
import { tickerNoTexto } from '~/utils/tickerClass'

export interface ContextoDaConversa {
  rotulo: string
  icone?: IconeDaMoldura
  ticker?: string
  chat?: ContextoDoChat
}
export interface SugestaoDaConversa { texto: string; ticker?: string; icone?: 'calendario' | IconeDaMoldura }

const props = withDefaults(defineProps<{
  variante?: 'caixa' | 'linha'
  encaixada?: boolean
  largura?: number
  contexto?: ContextoDaConversa | null
  placeholder?: string
  exemplos?: string[]
  sugestoes?: SugestaoDaConversa[] | false
  whatsapp?: boolean
  sugestoesNoCelular?: 'pilha' | 'fileira'
}>(), { variante: 'caixa', encaixada: false, largura: 820, contexto: null, placeholder: undefined, exemplos: () => [], sugestoes: undefined, whatsapp: true, sugestoesNoCelular: undefined })
/** o texto do campo: v-model:valor (ou :valor, só o texto inicial) */
const texto = defineModel<string>('valor', { default: '' })
const pilha = computed(() => (props.sugestoesNoCelular ?? (props.encaixada ? 'fileira' : 'pilha')) === 'pilha')

const route = useRoute()
const painel = useChatPainel()
const chat = useNuChat()
const { perfil } = useMoldura()
const assina = computed(() => perfil.value === 'assinante')

/* ——— o seletor de contexto ——— */
interface Opcao { id: string; rotulo: string; icone?: IconeDaMoldura; ticker?: string; chat?: ContextoDoChat; bancos?: boolean }
const opcoes = computed<Opcao[]>(() => {
  const lista: Opcao[] = []
  const t = tickerDaRota(route.path)
  const daPagina: Opcao | null = props.contexto
    ? { id: 'pagina', ...props.contexto }
    : t ? { id: 'pagina', rotulo: t, ticker: t } : null
  if (daPagina) lista.push(daPagina)
  if (assina.value) lista.push({ id: 'carteira', rotulo: 'Minha carteira', bancos: true })
  if (!lista.length) lista.push({ id: 'mercado', rotulo: 'Mercado', icone: 'mercado' })
  return lista
})
const escolhida = ref<string | null>(null)
const opcao = computed(() => {
  const l = opcoes.value
  // na home e na carteira, quem assina pergunta da carteira; no resto, do que a página mostra
  const padrao = assina.value && (route.path === '/' || route.path.startsWith('/carteira')) ? 'carteira' : l[0]!.id
  return l.find((o) => o.id === (escolhida.value ?? padrao)) ?? l[0]!
})
const seletorAberto = ref(false)
const seletorId = useId()
const { connections, ensure } = useContasConectadas()
watch(assina, (a) => { if (a) ensure() }, { immediate: true })
const bancos = computed(() => connections.value.slice(0, 3).map((c) => siglaDaInstituicao(c.institution_name)))
function escolher(id: string) { escolhida.value = id; seletorAberto.value = false }

/* ——— o campo ——— */
const focado = ref(false)
const campo = ref<HTMLInputElement | null>(null)
const raiz = ref<HTMLElement | null>(null)
const respondendo = computed(() => chat.streaming.value)
const botao = computed(() => estadoDoEnviar(texto.value, respondendo.value))
const repouso = computed(() => props.placeholder ?? (assina.value ? 'Pergunte sobre o seu dinheiro' : 'Pergunte à Aportou'))
const frases = computed(() => (props.exemplos.length ? props.exemplos : [repouso.value]))
const trocando = computed(() => frases.value.length > 1 && !texto.value && !focado.value)
// o cv-swap tem 4 posições: as frases (até 3) e a primeira de novo, para a volta não pular
const quadros = computed(() => { const f = frases.value.slice(0, 3); while (f.length < 3) f.push(f[0]!); return [...f, f[0]!] })

const zap = computed(() => linkDoWhatsapp(undefined, mensagemParaOWhatsapp(texto.value)) ?? 'https://wa.me/5511940804337')

function enviar(q?: string) {
  if (!q && botao.value === 'parar') { chat.stop(); return }
  const t = (q ?? texto.value).trim()
  if (!t) { campo.value?.focus(); return }
  texto.value = ''
  campo.value?.blur()
  painel.perguntar(t, opcao.value.chat ? [opcao.value.chat] : [])
}
function anexar() { painel.abrir() }

function foraDoSeletor(e: MouseEvent) {
  if (!(e.target as Element | null)?.closest(`[data-seletor="${seletorId}"]`)) seletorAberto.value = false
}
watch(seletorAberto, (a) => {
  if (!import.meta.client) return
  if (a) document.addEventListener('click', foraDoSeletor, true)
  else document.removeEventListener('click', foraDoSeletor, true)
})
onBeforeUnmount(() => { if (import.meta.client) document.removeEventListener('click', foraDoSeletor, true) })

/* ——— as sugestões ——— */
const listaDeSugestoes = computed<SugestaoDaConversa[]>(() => {
  if (props.sugestoes === false) return []
  const base = props.sugestoes ?? sugestoesDaRota(route.path).map((s) => ({ texto: s, ticker: tickerNoTexto(s) ?? undefined }))
  return base.slice(0, props.variante === 'linha' ? 1 : 3)
})
</script>

<template>
  <div
    ref="raiz" class="ncv" :class="[`ncv--${variante}`, { 'ncv--encaixada': encaixada, 'ncv--foco': focado, 'ncv--viva': focado || !!texto.trim(), 'ncv--pilha': pilha }]"
    :style="{ '--ncv-largura': `${largura}px` }"
  >
    <div class="ncv__lugar nu-t4-in" style="animation-delay: .35s">
      <div aria-hidden="true" class="ncv__brilho nu-t4-glow" />
      <form class="ncv__anel" aria-label="Pergunte à Aportou" @submit.prevent="enviar()">
        <span aria-hidden="true" class="ncv__giro nu-cv-spin" />
        <div class="ncv__miolo">
          <div class="ncv__texto">
            <input
              ref="campo" v-model="texto" class="ncv__campo" type="text" enterkeyhint="send" autocomplete="off"
              :placeholder="trocando ? '' : frases[0]" aria-label="Pergunte à Aportou"
              @focus="focado = true" @blur="focado = false" @keydown.esc="campo?.blur()"
            >
            <span v-if="trocando" class="ncv__troca" aria-hidden="true">
              <span class="ncv__troca-fila nu-cv-swap"><span v-for="(f, k) in quadros" :key="k">{{ f }}</span></span>
            </span>
          </div>
          <div class="ncv__barra">
            <div class="ncv__esq">
              <button type="button" class="ncv__redondo ncv__mais" aria-label="Anexar um pedaço da página à conversa" title="Anexar um pedaço da página" @click="anexar">
                <MolduraIcone nome="mais" :tamanho="18" />
              </button>
              <div class="ncv__seletor" :data-seletor="seletorId">
                <button
                  type="button" class="ncv__contexto" :aria-label="`Contexto: ${opcao.rotulo}`"
                  :aria-haspopup="opcoes.length > 1 ? 'listbox' : undefined" :aria-expanded="opcoes.length > 1 ? seletorAberto : undefined"
                  :disabled="opcoes.length < 2" @click="seletorAberto = !seletorAberto"
                >
                  <span v-if="opcao.bancos && bancos.length" class="ncv__bancos" aria-hidden="true">
                    <span v-for="(b, i) in bancos" :key="i" :class="`ncv__banco ncv__banco--${i}`">{{ b }}</span>
                  </span>
                  <ChatLogoDoAtivo v-else-if="opcao.ticker" :ticker="opcao.ticker" :tamanho="22" :raio="6" />
                  <span v-else-if="opcao.icone || opcao.bancos" class="ncv__ctx-ico" aria-hidden="true"><MolduraIcone :nome="opcao.icone ?? 'carteira'" :tamanho="14" /></span>
                  <span class="ncv__ctx-nome">{{ opcao.rotulo }}</span>
                  <svg v-if="opcoes.length > 1" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ncv__ctx-seta"><path d="M7 10l5 5 5-5" /></svg>
                </button>
                <ul v-if="seletorAberto" class="ncv__opcoes" role="listbox" :aria-label="'O que a Aportou lê'">
                  <li v-for="o in opcoes" :key="o.id" role="option" :aria-selected="o.id === opcao.id">
                    <button type="button" class="ncv__opcao" :class="{ 'ncv__opcao--sim': o.id === opcao.id }" @click="escolher(o.id)">{{ o.rotulo }}</button>
                  </li>
                </ul>
              </div>
            </div>
            <div class="ncv__dir">
              <a
                v-if="whatsapp" :href="zap" target="_blank" rel="noopener" class="ncv__zap"
                title="O que você digitou segue com você para o WhatsApp" aria-label="Continuar no WhatsApp com o que você digitou"
              >
                <span class="ncv__zap-bola" aria-hidden="true"><MolduraIcone nome="whatsapp" :tamanho="16" /></span>
                <span class="ncv__zap-txt">Continuar no WhatsApp</span>
              </a>
              <button
                type="submit" class="ncv__enviar" :class="[`ncv__enviar--${botao}`, { 'nu-cv-send': botao === 'aceso' }]"
                :aria-label="botao === 'parar' ? 'Parar a resposta' : 'Enviar'" :aria-disabled="botao === 'apagado' ? 'true' : undefined"
              >
                <span v-if="botao === 'parar'" class="ncv__quadrado" aria-hidden="true" />
                <MolduraIcone v-else nome="enviar" :tamanho="18" />
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
    <div v-if="listaDeSugestoes.length" class="ncv__sugs">
      <button
        v-for="(s, k) in listaDeSugestoes" :key="s.texto" type="button" class="ncv__sug nu-t4-pop"
        :style="{ animationDelay: `${0.9 + k * 0.08}s` }" @click="enviar(s.texto)"
      >
        <ChatLogoDoAtivo v-if="s.ticker" :ticker="s.ticker" :tamanho="22" :raio="6" />
        <span v-else class="ncv__sug-ico" aria-hidden="true"><MolduraIcone :nome="s.icone ?? 'mercado'" :tamanho="14" /></span>
        {{ s.texto }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.ncv { position: relative; z-index: 2; }
.ncv--encaixada { margin-top: -56px; }
.ncv--caixa .ncv__lugar { width: min(var(--ncv-largura), 100%); margin: 0 auto; }
.ncv__lugar { position: relative; }
/* o brilho colorido por baixo só acende em foco ou com texto (T5Conversa, estados
   02 e 03); em repouso (01) a caixa tem só o fio e a sombra, e o pé fica branco */
.ncv:not(.ncv--viva) .ncv__brilho { display: none; }
.ncv__brilho {
  position: absolute; left: 60px; right: 60px; top: 40px; bottom: -6px; z-index: 0; border-radius: 48px;
  background: var(--nu-conversa-brilho); filter: blur(30px); opacity: .55; pointer-events: none;
}
.ncv__anel {
  position: relative; z-index: 1; margin: 0; padding: 1px; overflow: hidden; border-radius: var(--nu-r-conversa);
  background: var(--nu-conversa-contorno); box-shadow: var(--nu-conversa-sombra);
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.ncv--foco .ncv__anel { box-shadow: var(--nu-conversa-foco), var(--nu-conversa-sombra); }
.ncv__giro { position: absolute; left: 50%; top: 50%; width: 1000px; height: 1000px; margin: -500px 0 0 -500px; background: var(--nu-conversa-anel); }
.ncv__miolo {
  position: relative; border-radius: calc(var(--nu-r-conversa) - 1px); background: var(--nu-conversa-fundo);
  box-shadow: inset 0 1px 0 var(--nu-white), inset 0 -1px 0 rgba(17, 24, 39, .03);
  height: 112px; padding: 18px 12px 12px 22px; display: flex; flex-direction: column; justify-content: space-between;
}
.ncv__texto { position: relative; height: 28px; }
.ncv__campo {
  width: 100%; height: 28px; border: 0; outline: 0; padding: 0; background: transparent; font: inherit;
  font-size: 18px; font-weight: 400; letter-spacing: -0.005em; color: var(--nu-ink); caret-color: var(--nu-blue);
}
.ncv__campo::placeholder { color: var(--nu-placeholder); opacity: 1; }
.ncv__campo:focus-visible { outline: 0; }
.ncv__troca { position: absolute; inset: 0; height: 28px; overflow: hidden; pointer-events: none; font-size: 18px; color: var(--nu-placeholder); }
.ncv__troca-fila { display: block; height: 112px; }
.ncv__troca-fila span { display: block; height: 28px; line-height: 28px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.ncv__barra { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-left: -8px; }
.ncv__esq, .ncv__dir { display: flex; align-items: center; gap: 8px; min-width: 0; }
.ncv__dir { gap: 10px; flex: none; }
.ncv__redondo {
  width: 36px; height: 36px; flex: none; border: 1px solid var(--nu-conversa-fio); background: var(--nu-white); border-radius: 50%;
  display: grid; place-items: center; color: var(--nu-lateral-texto); cursor: pointer; padding: 0;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.ncv__redondo:hover { background: var(--nu-band); color: var(--nu-ink); }
.ncv__seletor { position: relative; min-width: 0; }
.ncv__contexto {
  display: flex; align-items: center; gap: 7px; height: 34px; max-width: 100%; padding: 0 9px 0 6px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-conversa-fio); background: var(--nu-conversa-chip); color: var(--nu-ink);
  font: inherit; font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap; cursor: pointer;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ncv__contexto:disabled { cursor: default; padding-right: 12px; }
.ncv__contexto:not(:disabled):hover { border-color: var(--nu-line); background: var(--nu-white); }
.ncv__ctx-nome { overflow: hidden; text-overflow: ellipsis; }
.ncv__ctx-seta { color: var(--nu-placeholder); flex: none; }
.ncv__ctx-ico, .ncv__sug-ico {
  width: 22px; height: 22px; flex: none; border-radius: 50%; background: var(--nu-blue-bg); color: var(--nu-blue); display: grid; place-items: center;
}
.ncv__sug-ico { background: var(--nu-lateral); color: var(--nu-lateral-texto); }
.ncv__bancos { display: flex; }
.ncv__banco {
  width: 20px; height: 20px; flex: none; border-radius: 50%; display: grid; place-items: center; font-size: 8px; font-weight: var(--nu-w-medio);
  box-shadow: 0 0 0 1.5px var(--nu-white); position: relative; text-transform: lowercase;
}
.ncv__banco + .ncv__banco { margin-left: -4px; }
.ncv__banco--0 { z-index: 3; background: var(--nu-ink); color: var(--nu-white); }
.ncv__banco--1 { z-index: 2; background: var(--nu-lateral-kbd); color: var(--nu-ink); }
.ncv__banco--2 { background: var(--nu-blue-pale); color: var(--nu-ink); }
.ncv__opcoes {
  position: absolute; left: 0; top: calc(100% + 8px); z-index: 10; min-width: 200px; margin: 0; padding: 6px; list-style: none;
  border-radius: 16px; background: var(--nu-white); box-shadow: var(--nu-shadow-float); animation: nu-t4pop .3s cubic-bezier(.2, .8, .2, 1) both;
}
.ncv__opcao {
  display: flex; width: 100%; min-height: 40px; align-items: center; padding: 0 12px; border: 0; border-radius: 10px; background: transparent;
  font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-ink); cursor: pointer; text-align: left;
}
.ncv__opcao:hover, .ncv__opcao--sim { background: var(--nu-band); }

.ncv__zap {
  display: flex; align-items: center; gap: 7px; height: 36px; padding: 0 14px 0 5px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-lateral-fio); background: var(--nu-conversa-chip); color: var(--nu-ink);
  font-size: 13.5px; font-weight: var(--nu-w-medio); white-space: nowrap;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), border-color var(--nu-dur-media) var(--nu-ease-cor);
}
.ncv__zap:hover { background: var(--nu-white); border-color: var(--nu-line); color: var(--nu-ink); }
.ncv__zap-bola { width: 26px; height: 26px; flex: none; border-radius: 50%; background: var(--nu-whatsapp-fundo); display: grid; place-items: center; }

.ncv__enviar {
  width: 40px; height: 40px; flex: none; border: 0; padding: 0; border-radius: 50%; display: grid; place-items: center; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.ncv__enviar--apagado { background: var(--nu-enviar-apagado); color: var(--nu-enviar-apagado-tinta); cursor: default; }
.ncv__enviar--aceso { background: var(--nu-enviar-aceso); color: var(--nu-white); box-shadow: var(--nu-enviar-sombra); }
.ncv__enviar--aceso:hover { filter: brightness(1.06); }
.ncv__enviar--aceso:active { transform: scale(.94); }
.ncv__enviar--parar { background: var(--nu-ink); box-shadow: var(--nu-parar-sombra); }
.ncv__quadrado { width: 12px; height: 12px; border-radius: 3px; background: var(--nu-white); }
:is(.ncv__redondo, .ncv__contexto, .ncv__zap, .ncv__enviar, .ncv__opcao, .ncv__sug):focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

.ncv__sugs { position: relative; z-index: 3; display: flex; justify-content: center; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.ncv__sug {
  display: inline-flex; align-items: center; gap: 8px; flex: none; height: 36px; padding: 0 14px 0 8px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-lateral-fio); background: var(--nu-white); font: inherit; font-size: 14px; font-weight: var(--nu-w-texto);
  color: var(--nu-ink); white-space: nowrap; cursor: pointer;
  transition: border-color var(--nu-dur-media) var(--nu-ease-cor), box-shadow var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-media) var(--nu-ease-saida);
}
.ncv__sug:hover { border-color: var(--nu-line); box-shadow: var(--nu-cartao-sombra); transform: translateY(-1px); }
.ncv__sug:active { transform: scale(.98); }

/* ——— a variante de uma linha (R1Rankings): 56px, ocupa a largura, as sugestões ao lado ——— */
.ncv--linha { display: flex; align-items: center; gap: 10px; }
.ncv--linha .ncv__lugar { flex: 1; min-width: 0; }
.ncv--linha .ncv__brilho { left: 80px; right: 80px; top: 26px; }
.ncv--linha .ncv__anel { border-radius: 29px; box-shadow: var(--nu-conversa-sombra-linha); }
.ncv--foco.ncv--linha .ncv__anel { box-shadow: var(--nu-conversa-foco), var(--nu-conversa-sombra-linha); }
.ncv--linha .ncv__miolo { height: 56px; border-radius: 28px; padding: 0 8px 0 10px; flex-direction: row; align-items: center; gap: 10px; }
.ncv--linha .ncv__texto { order: 2; flex: 1; min-width: 0; height: 24px; padding-left: 4px; }
.ncv--linha .ncv__campo, .ncv--linha .ncv__troca { height: 24px; font-size: 15px; }
.ncv--linha .ncv__troca { left: 4px; }
.ncv--linha .ncv__troca-fila { height: 96px; }
.ncv--linha .ncv__troca-fila span { height: 24px; line-height: 24px; }
.ncv--linha .ncv__barra { display: contents; }
.ncv--linha .ncv__esq { order: 1; }
.ncv--linha .ncv__dir { order: 3; gap: 8px; }
.ncv--linha .ncv__zap { width: 36px; height: 36px; padding: 0; justify-content: center; }
.ncv--linha .ncv__zap-bola { background: transparent; }
.ncv--linha .ncv__zap-txt { display: none; }
.ncv--linha .ncv__sugs { margin-top: 0; flex: none; }

/* ——— celular ——— */
@media (max-width: 1023px) {
  .ncv--encaixada { margin-top: -36px; }
  .ncv__brilho { left: 30px; right: 30px; }
  .ncv__miolo { height: 104px; padding: 14px 8px 8px 18px; }
  .ncv__campo, .ncv__troca { font-size: 16px; }
  .ncv__barra { margin-left: -10px; }
  .ncv__esq { gap: 2px; }
  .ncv__dir { gap: 4px; }
  .ncv__mais { width: 44px; height: 44px; border: 0; }
  .ncv__contexto { height: 38px; font-size: 14px; }
  .ncv__zap { width: 44px; height: 44px; padding: 0; justify-content: center; }
  .ncv__zap-bola { background: transparent; }
  .ncv__zap-txt { display: none; }
  .ncv__enviar { width: 44px; height: 44px; }
  .ncv__sugs { justify-content: flex-start; flex-wrap: nowrap; overflow-x: auto; margin: 16px -20px 0; padding: 0 20px 4px; scrollbar-width: none; }
  .ncv__sug { height: 44px; border-radius: 16px; font-size: 15px; }
  /* a pilha dos _cel (A1Ativo, ZPrecoTeto): uma por linha, do tamanho do texto, sem passar da coluna */
  .ncv--pilha .ncv__sugs { flex-direction: column; align-items: flex-start; overflow: visible; margin: 14px 0 0; padding: 0; gap: 10px; }
  .ncv--pilha .ncv__sug { max-width: 100%; height: auto; min-height: 44px; padding-block: 8px; white-space: normal; text-align: left; line-height: 1.3; }
  .ncv--linha { flex-direction: column; align-items: stretch; }
  .ncv--linha .ncv__miolo { height: 56px; padding: 0 6px 0 8px; }
  .ncv--linha .ncv__mais { width: 36px; height: 36px; }
  .ncv--linha .ncv__contexto { display: none; }
  .ncv--linha .ncv__sugs { margin-top: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .ncv__anel, .ncv__redondo, .ncv__contexto, .ncv__zap, .ncv__enviar, .ncv__sug { transition: none; }
  .ncv__opcoes { animation: none; }
}
</style>
