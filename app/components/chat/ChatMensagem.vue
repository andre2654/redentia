<script setup lang="ts">
// Uma mensagem do painel do chat (02/11/2026; vestida de Aportou em 11/11/2026).
// A da pessoa: balão cobalto à direita, com os chips do que ela mostrou da
// página. A da IA: o avatar carvão com o corte e o balão branco com fio, e as
// palavras surgindo do desfoque à medida que o stream chega
// (utils/revelar-palavras.ts). As fontes ficam dentro do balão, em chips de
// contorno; as perguntas de continuação, embaixo dele.
// Palavra já revelada nunca anima de novo; movimento reduzido = texto puro.
// O markdown é o mesmo do chat da /busca (utils/markdown.ts, escapa antes).
// Robustez (11/11/2026): a mensagem chega com nu-fade em --nu-dur-lenta; o erro
// é a frase em vermelho com o ícone e um fio vermelho no balão (fio, não uma
// caixa dentro do balão); fontes e continuações com hover, apertado e foco.
// A forma nova (05/12/2026, motor novo da conversa): o texto vem em bolhas
// curtas separadas por linha em branco, cada uma o seu balão (o avatar só na
// primeira), com as peças (ChatPeca) no ponto do fio em que chegaram; botões e
// lista embaixo da última (ChatEscolhas); a reação da IA é o selo no canto da
// bolha da pessoa. Só o motor novo corta em bolhas (msg.motor, de session.start
// ou de meta.motor/meta.forma no histórico); o motor atual fica num balão só,
// ocupando a linha, como sempre foi, ao vivo e ao reabrir.
// Os cartões de ativo e a figurinha (leva 2, 05/12/2026; utils/chat-cartoes.ts):
// um ativo vira o PecaAtivo, dois ou mais o carrossel, no ponto do fio em que
// chegaram (antes do texto, quando vieram antes dele); a figurinha fica logo
// abaixo da resposta.
import type { NuChatCitation, NuChatMsg } from '~/composables/useNuChat'
import { cartoesNoTopo } from '~/utils/chat-cartoes'
import type { ItemDaResposta } from '~/utils/chat-forma'
import { emBolhas } from '~/types/chat-pecas'
import { agendarPalavras, contarPalavras, cortarPalavraIncompleta, envolverPalavras } from '~/utils/revelar-palavras'
import { marcasDeFonte, rotulosDoAtivo } from '~/utils/chat-ativos'

const props = defineProps<{
  msg: NuChatMsg
  /** esta é a resposta que está chegando agora */
  aoVivo: boolean
  /** follow-ups só na última resposta e fora do streaming */
  mostrarFollowups: boolean
  /** volta do login quando a sessão expira */
  loginHref: string
  /** botões e lista aceitam toque (só na última resposta, fora do streaming) */
  escolhasAtivas?: boolean
}>()
const emit = defineEmits<{ (e: 'followup', t: string): void; (e: 'escolher', t: string): void; (e: 'tentar'): void }>()

/** o erro dá saída (07/12/2026): "Tentar de novo" na última resposta, menos na
 *  sessão vencida (o "Entrar de novo") e na assinatura (o quiz já abriu) */
const podeTentar = computed(() => !!props.msg.error && !props.msg.authExpired && !props.msg.semNovaTentativa && props.mostrarFollowups)

// Só anima a resposta que nasceu no painel: conversa reaberta do histórico
// entra inteira. Decidido uma vez, no setup.
const calmo = import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const animar = props.msg.role === 'assistant' && !props.msg.done && !calmo

/** o HTML de uma bolha, com as palavras surgindo (cada bolha tem a sua agenda) */
function htmlDaBolha(texto: string, n: number): string {
  const base = marcasDeFonte(chatMarkdown(texto))
  if (!animar || import.meta.server) return base
  const chave = `${props.msg.id}:${n}`
  const agora = performance.now()
  const agenda = agendarPalavras(agendaDe(chave), contarPalavras(base), agora)
  agendas.set(chave, agenda)
  return envolverPalavras(base, agenda, agora)
}

type Linha = (ItemDaResposta & { chave: string; html?: string; ultima?: boolean })
/** a resposta em linhas: as bolhas e as peças na ordem do fio; a última bolha leva ativos, erro e fontes */
const linhas = computed<Linha[]>(() => {
  const terminou = !props.aoVivo || !!props.msg.done || !!props.msg.error
  const m = props.msg
  // a resposta só de botões ou lista: o texto do evento faz as vezes da bolha
  const texto = m.content || (!m.pecas?.length ? m.botoes?.texto ?? m.lista?.texto ?? '' : '')
  const visivel = animar ? cortarPalavraIncompleta(texto, terminou) : texto
  const itens: Linha[] = itensDaResposta(visivel, m.pecas ?? [], emBolhas(m)).map((it) =>
    it.k === 'bolha' ? { ...it, chave: `b${it.n}`, html: htmlDaBolha(it.texto, it.n) } : { ...it, chave: `p${it.peca.id}` })
  let ultima = -1
  for (let i = itens.length - 1; i >= 0; i--) if (itens[i]!.k === 'bolha') { ultima = i; break }
  // o que mora no balão (ativos, erro, fontes) sem bolha de texto: um balão só para eles
  const precisa = !!m.error || !!m.citations.length || !!m.ativos?.length
  // a resposta só de cartões de ativo não ganha balão vazio
  if (ultima === -1 && (precisa || (!itens.length && !m.cartoesDeAtivo))) {
    itens.push({ k: 'bolha', texto: '', n: -1, chave: 'b-fim', html: '' })
    ultima = itens.length - 1
  }
  if (ultima >= 0) itens[ultima] = { ...itens[ultima]!, ultima: true }
  return itens
})

function chipFonte(c: NuChatCitation): string {
  // com a data de publicação, o selo do quadro Assistente-IA: "Money Times · 02/10"
  const dia = diaMesDaFonte(c.publishedAt)
  if (dia) return [c.publisher || c.title, dia].filter(Boolean).join(' · ')
  return [c.publisher, c.title].filter(Boolean).join(' · ')
}
const LIMITE_FONTES = 4
const fontesAbertas = ref(false)
const fontesVisiveis = computed(() => (fontesAbertas.value ? props.msg.citations : props.msg.citations.slice(0, LIMITE_FONTES)))
const fontesEscondidas = computed(() => (fontesAbertas.value ? 0 : Math.max(0, props.msg.citations.length - LIMITE_FONTES)))

/** os cartões de ativo da resposta: em cima (chegaram antes do texto) ou embaixo dele */
const cartoes = computed(() => props.msg.cartoesDeAtivo?.cartoes.map((c) => c.cartao) ?? [])
const cartoesEmCima = computed(() => cartoes.value.length > 0 && cartoesNoTopo(props.msg))
const cartoesEmbaixo = computed(() => cartoes.value.length > 0 && !cartoesEmCima.value)
</script>

<script lang="ts">
// a agenda de cada resposta sobrevive ao painel fechar e abrir de novo
const agendas = new Map<string, number[]>()
function agendaDe(id: string): number[] { return agendas.get(id) ?? [] }
</script>

<template>
  <div v-if="msg.role === 'user'" class="cms cms--eu">
    <div v-if="msg.contextos?.length" class="cms__ctxs" aria-label="O que foi mostrado à IA">
      <span v-for="c in msg.contextos" :key="c.rotulo" class="cms__ctx">
        <ChatIconeContexto :tipo="c.tipo" />{{ c.rotulo }}
      </span>
    </div>
    <!-- uma linha só: a bolha é pre-wrap, espaço do template viraria texto -->
    <div class="cms__bolha" :class="{ 'cms__bolha--reagida': !!msg.reacao }">{{ msg.content }}<span v-if="msg.reacao" class="cms__reacao" role="img" :aria-label="`A Aportou reagiu com ${msg.reacao}`">{{ msg.reacao }}</span></div>
  </div>

  <div v-else class="cms cms--ia" :class="{ 'cms--bolhas': emBolhas(msg) }">
    <div v-if="cartoesEmCima" class="cms__linha">
      <span class="cms__avatar" aria-hidden="true"><MarcaCorte :largura="16" cor="var(--nu-blue-on-dark)" /></span>
      <PecaAtivo v-if="cartoes.length === 1" :cartao="cartoes[0]!" class="cms__peca cms__peca--ativo" />
      <ChatCarrosselDeAtivos v-else :cartoes="cartoes" class="cms__peca cms__peca--carrossel" />
    </div>
    <div v-for="(it, k) in linhas" :key="it.chave" class="cms__linha" :class="{ 'cms__linha--segue': k > 0 || cartoesEmCima }">
      <span v-if="k === 0 && !cartoesEmCima" class="cms__avatar" aria-hidden="true"><MarcaCorte :largura="16" cor="var(--nu-blue-on-dark)" /></span>
      <span v-else class="cms__vao" aria-hidden="true" />
      <ChatPeca v-if="it.k === 'peca'" :peca="it.peca.peca" class="cms__peca" />
      <div v-else class="cms__balao" :class="{ 'cms__balao--erro': !!msg.error && !msg.content && it.ultima }">
        <!-- eslint-disable-next-line vue/no-v-html — chatMarkdown escapa tudo antes -->
        <div v-if="it.html" class="cms__corpo" v-html="it.html" />
        <template v-if="it.ultima">
          <div v-if="msg.ativos?.length && (msg.done || !aoVivo)" class="cms__ativos" aria-label="Ativos citados">
            <NuxtLink v-for="a in msg.ativos" :key="a.ticker" :to="`/asset/${a.ticker}`" class="cms__ativo" :title="a.nome">
              <span class="cms__ativo-tk">{{ a.ticker }}</span>
              <span v-if="rotulosDoAtivo(a).preco" class="cms__ativo-preco">{{ rotulosDoAtivo(a).preco }}</span>
              <span
                v-if="rotulosDoAtivo(a).variacao"
                class="cms__ativo-var"
                :class="{ 'cms__ativo-var--sobe': rotulosDoAtivo(a).sobe === true, 'cms__ativo-var--cai': rotulosDoAtivo(a).sobe === false }"
              >{{ rotulosDoAtivo(a).variacao }}</span>
            </NuxtLink>
          </div>

          <div v-if="msg.error" class="cms__erro" role="alert">
            <svg class="cms__erro-icone" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5h.01" /></svg>
            <span class="cms__erro-txt">{{ msg.error }}</span>
            <NuxtLink v-if="msg.authExpired" :to="loginHref" class="cms__entrar">Entrar de novo</NuxtLink>
            <button v-else-if="podeTentar" type="button" class="cms__entrar" @click="emit('tentar')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.34-5.66" /><path d="M20 4v5h-5" /></svg>
              Tentar de novo
            </button>
          </div>

          <div v-if="msg.citations.length && (msg.done || !aoVivo)" class="cms__fontes" aria-label="Fontes">
            <template v-for="c in fontesVisiveis" :key="c.url || c.title">
              <a v-if="c.url" :href="c.url" target="_blank" rel="noopener noreferrer nofollow" class="cms__fonte cms__fonte--link" :title="c.publishedAt ? c.title : undefined">{{ chipFonte(c) }}</a>
              <span v-else class="cms__fonte">{{ chipFonte(c) }}</span>
            </template>
            <button v-if="fontesEscondidas > 0" type="button" class="cms__fonte cms__fonte--mais" @click="fontesAbertas = true">+{{ fontesEscondidas }} fontes</button>
          </div>
        </template>
      </div>
    </div>

    <div v-if="cartoesEmbaixo" class="cms__linha cms__linha--segue">
      <span class="cms__vao" aria-hidden="true" />
      <PecaAtivo v-if="cartoes.length === 1" :cartao="cartoes[0]!" class="cms__peca cms__peca--ativo" />
      <ChatCarrosselDeAtivos v-else :cartoes="cartoes" class="cms__peca cms__peca--carrossel" />
    </div>

    <div v-if="msg.figurinha" class="cms__linha cms__linha--segue">
      <span class="cms__vao" aria-hidden="true" />
      <ChatFigurinha :chave="msg.figurinha.chave" :base="msg.figurinha.base" :tamanho="120" />
    </div>

    <ChatEscolhas
      v-if="(msg.botoes || msg.lista) && (msg.done || !aoVivo)"
      :botoes="msg.botoes" :lista="msg.lista" :escolha="msg.escolha" :ativo="!!escolhasAtivas"
      @escolher="emit('escolher', $event)"
    />

    <div v-if="mostrarFollowups && msg.followups.length" class="cms__segue">
      <button v-for="(f, k) in msg.followups" :key="f" type="button" class="cms__chip" :style="{ '--k': k }" @click="emit('followup', f)">{{ f }}</button>
    </div>
  </div>
</template>

<style scoped>
/* os ativos que a IA consultou: o chip com o preço e a variação, que leva ao ativo */
.cms__ativos { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.cms__ativo {
  display: inline-flex; align-items: baseline; gap: 6px; padding: 5px 11px; border-radius: var(--nu-r-pill);
  box-shadow: inset 0 0 0 1px var(--nu-line-2); color: var(--nu-ink); text-decoration: none;
  font-size: var(--nu-fs-dense); font-variant-numeric: tabular-nums;
  transition: box-shadow var(--nu-dur-rapida) var(--nu-ease-saida), background var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cms__ativo:hover { box-shadow: inset 0 0 0 1px var(--nu-blue); }
.cms__ativo:focus-visible { outline: 2px solid var(--nu-blue); outline-offset: 2px; }
.cms__ativo-tk { font-weight: var(--nu-w-forte); }
.cms__ativo-preco { color: var(--nu-gray-3); }
.cms__ativo-var--sobe { color: var(--nu-green); }
.cms__ativo-var--cai { color: var(--nu-red); }
/* a marca de fonte [N] do texto */
.cms__corpo :deep(.cms__ref) { font-size: 0.7em; color: var(--nu-gray-3); margin-left: 1px; }

/* a mensagem entra subindo (nu-fade) */
.cms { animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }

.cms--eu { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; margin: 16px 0 12px; }
.cms__ctxs { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; max-width: 92%; }
.cms__ctx {
  display: inline-flex; align-items: center; gap: 6px; max-width: 240px;
  padding: 5px 11px 5px 8px; border-radius: var(--nu-r-pill);
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2);
  color: var(--nu-gray-3); font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
/* o balão da pessoa: cobalto, com a ponta embaixo à direita */
.cms__bolha {
  background: var(--nu-blue); color: var(--nu-white);
  font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5;
  padding: 11px 16px; border-radius: 20px 20px 5px 20px; max-width: 84%;
  white-space: pre-wrap; overflow-wrap: break-word;
}

.cms--ia { margin: 0 0 16px; }
.cms__linha { display: flex; align-items: flex-start; gap: 10px; }
/* as bolhas e as peças seguintes: sem avatar, alinhadas à primeira */
.cms__linha--segue { margin-top: 6px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.cms__vao { flex: none; width: 30px; }
/* as peças na largura do quadro X1Chat (440px; o cartão do ativo, 320); no
   painel, que é mais estreito, elas ocupam a linha */
.cms__peca { flex: 0 1 440px; min-width: 0; }
.cms__peca--ativo { flex-basis: 320px; }
.cms__peca--carrossel { flex: 1 1 auto; }
/* em bolhas (a voz nova, curta) o balão abraça o texto em vez de esticar até a borda */
.cms--bolhas .cms__balao { flex: 0 1 auto; max-width: 560px; }
/* a reação da IA: o selo pequeno no canto da bolha da pessoa */
.cms__bolha--reagida { position: relative; margin-bottom: 8px; }
.cms__reacao {
  position: absolute; left: -12px; bottom: -12px; width: 28px; height: 28px; border-radius: 50%;
  display: grid; place-items: center; background: var(--nu-white); box-shadow: var(--nu-shadow-branco), 0 0 0 2px var(--nu-page);
  font-size: 15px; line-height: 1; white-space: normal;
  animation: cms-reagir var(--nu-dur-lenta) var(--nu-ease-saida) both;
}
@keyframes cms-reagir { from { opacity: 0; transform: scale(.4) translateY(6px); } }
/* o avatar da IA: o corte do "t" no círculo carvão */
.cms__avatar {
  flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--nu-ink);
  display: grid; place-items: center;
}
/* o balão da IA: branco com fio, com a ponta em cima à esquerda */
.cms__balao {
  flex: 1; min-width: 0; padding: 14px 16px; border-radius: 5px 20px 20px 20px;
  background: var(--nu-white); box-shadow: inset 0 0 0 1px var(--nu-line-2);
  display: flex; flex-direction: column; gap: 12px;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
/* a resposta que não veio: o fio do balão no vermelho */
.cms__balao--erro { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nu-red) 32%, var(--nu-line-2)); }
.cms__corpo { color: var(--nu-ink); min-width: 0; }
.cms__corpo :deep(p) { margin: 0 0 12px; font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; overflow-wrap: break-word; }
.cms__corpo :deep(ul), .cms__corpo :deep(ol) { margin: 0 0 12px; padding-left: 20px; font-size: var(--nu-fs-md); font-weight: var(--nu-w-texto); line-height: 1.5; }
.cms__corpo :deep(li) { margin: 0 0 6px; padding-left: 2px; }
.cms__corpo :deep(ul > li::marker) { color: var(--nu-blue); }
.cms__corpo :deep(ol > li::marker) { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); }
.cms__corpo :deep(strong) { font-weight: var(--nu-w-medio); }
.cms__corpo :deep(a) { color: var(--nu-blue-text); font-weight: var(--nu-w-medio); text-decoration: underline; text-underline-offset: 2px; }
/* a tabela do markdown, no desenho da .nu-tabela--p (segunda passada): cabeçalho 13/600 cinza em sentença,
   linhas de 48 com o fio do cartão, números tabulares */
.cms__corpo :deep(.md-table) { overflow-x: auto; margin: 0 0 12px; }
.cms__corpo :deep(table) { border-collapse: collapse; min-width: 100%; }
.cms__corpo :deep(th) {
  text-align: left; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio);
  padding: 4px 16px 10px 0; white-space: nowrap;
  border-bottom: 1px solid var(--nu-painel-fio);
}
.cms__corpo :deep(td) {
  font-size: var(--nu-fs-sm); font-weight: var(--nu-w-texto); line-height: 1.45; padding: 13px 16px 13px 0;
  border-top: 1px solid var(--nu-cartao-fio); font-variant-numeric: tabular-nums; vertical-align: top;
}
.cms__corpo :deep(tbody tr:first-child td) { border-top: 0; }
.cms__corpo :deep(th:last-child), .cms__corpo :deep(td:last-child) { padding-right: 0; }
.cms__corpo :deep(code) { background: var(--nu-painel); border-radius: var(--nu-r-tag-p); padding: 1px 6px; font-size: var(--nu-fs-sm); }
.cms__corpo :deep(:last-child) { margin-bottom: 0; }

/* a palavra surgindo do desfoque (a keyframe está em base.css) */
.cms__corpo :deep(.rp) { display: inline-block; animation: nu-palavra var(--nu-dur-lenta) var(--nu-ease-saida) backwards; }
.cms__corpo :deep(.rp--ja) { animation: none; }

/* o erro: a frase com o ícone, no vermelho, sem caixa dentro do balão */
.cms__erro {
  display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap;
  color: var(--nu-red-text); font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.45;
}
.cms__erro-icone { flex: none; margin-top: 1px; }
.cms__erro-txt { flex: 1; min-width: min(200px, 100%); }
.cms__entrar {
  display: inline-flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 14px; border: 0; border-radius: var(--nu-r-pill); cursor: pointer;
  background: var(--nu-ink); color: var(--nu-white); font: inherit; font-size: var(--nu-fs-dense); font-weight: var(--nu-w-medio); text-decoration: none;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cms__entrar:hover { background: var(--nu-gray-3); color: var(--nu-white); }
.cms__entrar:active { transform: scale(.98); }
.cms__entrar:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }

/* as fontes: chips de contorno, dentro do balão */
.cms__fontes { display: flex; flex-wrap: wrap; gap: 6px; animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; }
.cms__fonte {
  display: inline-block; max-width: 100%; padding: 4px 10px; border-radius: var(--nu-r-pill); border: 0;
  background: transparent; box-shadow: inset 0 0 0 1px var(--nu-line);
  color: var(--nu-gray); font: inherit; font-size: var(--nu-fs-xs); font-weight: var(--nu-w-medio); line-height: 1.5;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  transition: box-shadow var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), background-color var(--nu-dur-media) var(--nu-ease-cor);
}
.cms__fonte--link:hover, .cms__fonte--mais:hover { box-shadow: inset 0 0 0 1.5px var(--nu-ink); color: var(--nu-ink); }
.cms__fonte--mais { cursor: pointer; color: var(--nu-ink); font-weight: var(--nu-w-medio); }

/* as perguntas de continuação: os botões de resposta do quadro X1Chat (a
   pílula branca de contorno cobalto), alinhados ao balão */
.cms__segue { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; padding-left: 40px; }
.cms__chip {
  min-height: 44px; max-width: 100%; text-align: left; padding: 8px 18px; border: 0; border-radius: var(--nu-r-pill);
  background: var(--nu-white); box-shadow: inset 0 0 0 1.5px var(--nu-blue); cursor: pointer;
  color: var(--nu-blue-text); font: inherit; font-size: var(--nu-fs-sm); font-weight: var(--nu-w-medio); line-height: 1.3;
  animation: nu-fade var(--nu-dur-lenta) var(--nu-ease-saida) both; animation-delay: calc(var(--k) * var(--nu-passo-cascata));
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.cms__chip:hover { background: var(--nu-blue); color: var(--nu-white); }
.cms__chip:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.cms__chip:active { transform: scale(.98); }

@media (max-width: 760px) {
  .cms__linha { gap: 8px; }
  .cms__avatar { width: 26px; height: 26px; }
  .cms__vao { width: 26px; }
  .cms__balao { padding: 12px 14px; }
  .cms__segue { padding-left: 34px; }
}
</style>
