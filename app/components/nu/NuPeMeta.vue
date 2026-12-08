<script setup lang="ts">
/**
 * NuPeMeta: o pé de conteúdo (segunda passada, 08/12/2026). Um fio e uma linha
 * de legenda cinza: a fonte e a metodologia à esquerda, "Atualizado em
 * dd/mm/aaaa" à direita, alinhados pela base; no celular empilha. É o pé do
 * ZPrecoTeto e o que a Apple põe no fim de uma página de produto: legenda,
 * fio, nada de pílula. Serve para todo pé de página e toda nota de fonte e de
 * aviso legal (era o CalcMetaStrip com chips, o rcm__pe, o agl__pe-nota, o
 * agh__rodape, o adv__fonte, o sz__nota, o gp-fonte…, e os NuFonte/NuRodapeFonte
 * pedidos pelas áreas).
 *
 *   <NuPeMeta :atualizado="lastUpdated" voltar="/calculadora/quanto-investir" voltar-rotulo="Calculadora de aporte mensal">
 *     Cálculos baseados na regra dos 4%. Fontes: <a href="…">Banco Central</a>.
 *   </NuPeMeta>
 *   <NuPeMeta :fontes="['Cotação: B3, pregão de 07/12/2026.', 'Proventos: avisos da B3.']" aviso />
 *   <NuPeMeta quieto>Ações. Atualizado depois de cada pregão.</NuPeMeta>     (a nota de um bloco, sem fio)
 *
 * Props
 *   atualizado   Date, ISO, "30/04/2026" ou "30 de abril de 2026": sai "Atualizado em 30/04/2026"
 *   prefixo      o texto antes da data (padrão "Atualizado em"; "Preços do pregão de", "Texto de")
 *   fontes       linhas de fonte, uma por linha (além do slot)
 *   aviso        true: "Conteúdo educativo. Não é recomendação de compra ou venda." numa linha
 *                própria; ou o texto do aviso
 *   voltar, voltarRotulo   o link de volta (NuLinkSeta 14px), à esquerda da data
 *   links        { rotulo, to }[]: links curtos no pé (Privacidade, Termos), sublinhados em 13,5
 *   quieto       sem o fio e sem o respiro de cima (a nota de fonte de um bloco)
 *   regua        põe o pé na régua da coluna (padding-inline: var(--nu-coluna)), para quem
 *                usa fora de uma seção que já tem a régua
 *   fim          o respiro até o rodapé escuro (--nu-respiro-pe): o pé é o último bloco da página
 *   como         a tag (div por padrão; footer quando é o pé da página)
 * Slot: o texto da fonte (pode ter links). O texto sai inteiro no HTML do servidor.
 */
import { dataDoPe } from '~/utils/data-do-pe'

const props = withDefaults(defineProps<{
  atualizado?: Date | string | null
  prefixo?: string
  fontes?: string[]
  aviso?: boolean | string
  voltar?: string
  voltarRotulo?: string
  links?: { rotulo: string; to: string }[]
  quieto?: boolean
  regua?: boolean
  fim?: boolean
  como?: string
}>(), { atualizado: null, prefixo: 'Atualizado em', como: 'div' })

const AVISO = 'Conteúdo educativo. Não é recomendação de compra ou venda.'
const data = computed(() => dataDoPe(props.atualizado))
const textoAviso = computed(() => (props.aviso === true ? AVISO : props.aviso || ''))
const iso = computed(() => {
  const d = data.value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return d ? `${d[3]}-${d[2]}-${d[1]}` : undefined
})
</script>

<template>
  <component :is="como" class="npm" :class="{ 'npm--quieto': quieto, 'npm--regua': regua, 'npm--fim': fim }">
    <div class="npm__linha">
      <div v-if="$slots.default || fontes?.length || textoAviso" class="npm__texto">
        <p v-if="$slots.default" class="npm__p"><slot /></p>
        <p v-for="f in fontes" :key="f" class="npm__p">{{ f }}</p>
        <p v-if="textoAviso" class="npm__p">{{ textoAviso }}</p>
      </div>
      <div v-if="voltar || links?.length || data" class="npm__lado">
        <NuLinkSeta v-if="voltar" :to="voltar" class="npm__voltar">{{ voltarRotulo ?? 'Voltar' }}</NuLinkSeta>
        <nav v-if="links?.length" class="npm__links" aria-label="Links do pé">
          <NuxtLink v-for="l in links" :key="l.to" :to="l.to" class="npm__link">{{ l.rotulo }}</NuxtLink>
        </nav>
        <p v-if="data" class="npm__data">{{ prefixo }} <time :datetime="iso">{{ data }}</time></p>
      </div>
    </div>
  </component>
</template>

<style scoped>
/* a caixa em :where: a margem de quem usa vence */
:where(.npm) { margin-top: 48px; }
:where(.npm--quieto) { margin-top: 0; }
.npm--regua { padding-inline: var(--nu-coluna); }
.npm--fim { padding-bottom: var(--nu-respiro-pe); }
.npm__linha {
  display: flex; align-items: baseline; justify-content: space-between; gap: 6px 32px; flex-wrap: wrap;
  padding-top: 24px; border-top: 1px solid var(--nu-cream-line);
  color: var(--nu-gray); font-size: var(--nu-fs-legenda); font-weight: var(--nu-w-texto); line-height: 1.5;
}
.npm--quieto .npm__linha { padding-top: 0; border-top: 0; }
.npm__texto { flex: 1 1 420px; max-width: var(--nu-prosa-w); min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.npm__p { margin: 0; text-wrap: pretty; }
.npm__p :deep(a) { color: inherit; text-decoration: underline; text-decoration-color: var(--nu-line); text-underline-offset: 3px; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.npm__p :deep(a:hover) { color: var(--nu-ink); }
.npm__lado { flex: none; display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 20px; margin-left: auto; }
.npm__voltar { font-size: 14px; }
.npm__links { display: flex; flex-wrap: wrap; gap: 4px 16px; }
.npm__link { color: var(--nu-gray); text-decoration: underline; text-decoration-color: var(--nu-line); text-underline-offset: 3px; transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.npm__link:hover { color: var(--nu-ink); }
.npm__data { margin: 0; white-space: nowrap; font-variant-numeric: tabular-nums; }
@media (max-width: 640px) {
  .npm__linha { flex-direction: column; align-items: flex-start; }
  .npm__texto { flex-basis: auto; }
  .npm__lado { margin-left: 0; }
}
</style>
