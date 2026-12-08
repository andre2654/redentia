<script setup lang="ts">
// Painel de uma ligação da cadeia de fornecimento (abre ao clicar na etiqueta
// do grafo: o valor ou "Indisponível"). Nos nós de resto ("Outros clientes",
// "Restante do custo") mostra a conta — total da DFP − listadas = resto. Mostra o que circula inteiro, cada
// valor com quem o informou e as provas — o trecho literal do documento, a
// data e o link. Sem valor, diz isso com todas as letras: a ligação existe
// pelas provas, o número é que nenhuma fonte deu.
//
// Chrome copiado do NuDayModal: Teleport pro body só depois do clique (nada
// no SSR), trap de Tab + foco devolvido (useModalA11y), Escape, clique fora e
// scroll-lock do <html>. Componente burro: o VM vem pronto do useAcao.
// Robustez (11/11/2026): o véu da base e a sombra de flutuar; entra com o fundo
// surgindo e o cartão subindo nos tokens e sai com o inverso, rápido; o fechar
// é o círculo de 44px com o X desenhado; o "Abrir documento ↗" ganha o
// sublinhado que aparece no hover (o mesmo do NuLinkSeta; o link segue com
// noreferrer, por isso não virou a peça). Usado também na /carteira.
// Segunda passada (08/12/2026): a casca é a NuFolha (branca, raio 24, título de
// seção 30px); "Cadeia de fornecimento" vira o apoio cinza (sem caixa alta); os
// rótulos Valor/Provas em 15px 600; as provas no painel creme da base.
import type { AcaoCadeiaDetalheVM } from '~/types/acao'

const props = defineProps<{ detalhe: AcaoCadeiaDetalheVM | null }>()
const emit = defineEmits<{ close: [] }>()

// a casca é a NuFolha da base (véu, foco preso, Esc, rolagem por dentro, folha do pé no celular)
const aberta = computed({ get: () => props.detalhe !== null, set: (v: boolean) => { if (!v) emit('close') } })
</script>

<template>
  <NuFolha v-model:aberta="aberta" :titulo="detalhe?.titulo ?? ''" apoio="Cadeia de fornecimento" :largura="680">
    <template v-if="detalhe">
        <p v-if="detalhe.oQue" class="acx__oque">{{ detalhe.oQue }}</p>

        <div class="acx__label">Valor</div>
        <!-- nó de resto: a conta que dá o número, com a fonte do total -->
        <template v-if="detalhe.conta">
          <ol class="acx__conta">
            <li v-for="(c, i) in detalhe.conta" :key="i" :class="{ 'acx__conta--total': c.sinal === '=' }">
              <span class="acx__sinal">{{ c.sinal }}</span>
              <span class="acx__crot">{{ c.rotulo }}</span>
              <span class="acx__cval">{{ c.valor }}</span>
            </li>
          </ol>
          <p v-if="detalhe.nota" class="acx__nota">{{ detalhe.nota }}</p>
          <p v-if="detalhe.fonteConta" class="acx__nota">
            Fonte do total:
            <a :href="detalhe.fonteConta.url" target="_blank" rel="noopener noreferrer" class="acx__link acx__link--inline">{{ detalhe.fonteConta.rotulo }} ↗</a>
          </p>
        </template>
        <ul v-else-if="detalhe.valores.length" class="acx__valores">
          <li v-for="(v, i) in detalhe.valores" :key="i">
            <span class="acx__num">{{ v.valor }}</span>
            <span class="acx__quando">{{ v.quando }}</span>
            <span v-if="v.por" class="acx__por">{{ v.por }}</span>
          </li>
        </ul>
        <p v-else class="acx__indisp">
          <span class="acx__num">Indisponível</span>
          <span class="acx__por">Nenhuma das fontes diz quanto. A ligação está provada pelos documentos abaixo; o valor não é estimado.</span>
        </p>

        <div v-if="detalhe.provas.length" class="acx__label acx__label--provas">{{ detalhe.provas.length > 1 ? 'Provas' : 'Prova' }}</div>
        <ol v-if="detalhe.provas.length" class="acx__provas">
          <li v-for="(p, i) in detalhe.provas" :key="i" class="nu-painel acx__prova">
            <div class="acx__meta">
              <span class="acx__fonte">{{ p.fonte }}</span>
              <span v-if="p.data"> · {{ p.data }}</span>
              <span v-if="p.por"> · da {{ p.por }}</span>
            </div>
            <blockquote class="acx__trecho">
              “{{ p.trecho }}”
              <span v-if="p.emIngles" class="acx__lang">trecho original, em inglês</span>
            </blockquote>
            <div class="acx__rodape">
              <span v-if="p.valor" class="acx__pvalor">{{ p.valor }}</span>
              <a :href="p.url" target="_blank" rel="noopener noreferrer" class="acx__link">Abrir documento ↗</a>
            </div>
          </li>
        </ol>

    </template>
    <template #pe>
      <NuBotaoSeta tamanho="p" variante="contorno" sem-seta @click="emit('close')">Fechar</NuBotaoSeta>
    </template>
  </NuFolha>
</template>

<style scoped>
/* segunda passada (08/12/2026): a casca é a NuFolha; aqui só o miolo */
.acx__oque { margin: 0 0 20px; color: var(--nu-gray-3); font-size: var(--nu-fs-md); line-height: 1.45; }
.acx__label { color: var(--nu-ink); font-size: 15px; font-weight: var(--nu-w-medio); }
.acx__label--provas { margin-top: 28px; padding-top: 24px; border-top: 1px solid var(--nu-cartao-fio); }

.acx__valores { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.acx__valores li, .acx__indisp { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
.acx__indisp { margin: 10px 0 0; }
.acx__num { color: var(--nu-ink); font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-texto); letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.acx__quando { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.acx__por { color: var(--nu-gray); font-size: 14px; line-height: 1.5; }
.acx__indisp .acx__por { flex-basis: 100%; }

.acx__conta { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.acx__conta li { display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; align-items: baseline; gap: 8px; }
.acx__sinal { color: var(--nu-gray); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); }
.acx__crot { color: var(--nu-gray-3); font-size: var(--nu-fs-md); }
.acx__cval { color: var(--nu-ink); font-size: var(--nu-fs-md); font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; white-space: nowrap; text-align: right; }
.acx__conta--total { margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--nu-cartao-fio); }
.acx__conta--total .acx__crot { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.acx__conta--total .acx__cval { font-size: var(--nu-fs-2xl); font-weight: var(--nu-w-texto); letter-spacing: -0.02em; }
.acx__nota { margin: 12px 0 0; color: var(--nu-gray); font-size: 14px; line-height: 1.5; }
.acx__link--inline { margin-left: 0; }
.acx__provas { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.acx__prova { padding: 16px 20px; }
.acx__meta { color: var(--nu-gray); font-size: 14px; }
.acx__fonte { color: var(--nu-ink); font-weight: var(--nu-w-medio); }
.acx__trecho {
  margin: 10px 0 0; padding: 0 0 0 12px; border-left: 2px solid var(--nu-blue);
  color: var(--nu-gray-3); font-size: 14px; line-height: 1.55; overflow-wrap: anywhere;
}
.acx__lang { display: block; margin-top: 6px; color: var(--nu-gray); font-size: 13px; }
.acx__rodape { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin-top: 12px; }
.acx__pvalor { color: var(--nu-ink); font-size: 14px; font-weight: var(--nu-w-medio); font-variant-numeric: tabular-nums; }
.acx__link {
  margin-left: auto; color: var(--nu-blue-text); font-size: 14px; font-weight: var(--nu-w-medio);
  text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; text-decoration-color: transparent;
  transition: text-decoration-color var(--nu-dur-media) var(--nu-ease-cor), opacity var(--nu-dur-rapida) var(--nu-ease-cor);
}
.acx__link:hover { text-decoration-color: currentColor; }
.acx__link:active { opacity: .72; }
@media (prefers-reduced-motion: reduce) { .acx__link { transition: none; } }
</style>
