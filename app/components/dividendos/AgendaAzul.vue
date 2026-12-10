<script setup lang="ts">
// O topo azul da agenda de dividendos (D1Dividendos, 07/12/2026): a trilha,
// o H1 da página na linha de cima (o mesmo texto de antes, só que pequeno,
// como no quadro), a troca de mês, o número de pagamentos da semana (ou do
// mês, quando a semana de hoje não cai nele) e as barras por dia. As barras
// saem no HTML do servidor e crescem com CSS; o leitor de tela lê o resumo.
// Os botões do topo são os da moldura: Entrar e Criar conta grátis (o quiz)
// para o visitante; quem tem conta não vê botão aqui.
import type { TopoAgenda } from '~/utils/agendaVisual'
import { dataBrAgenda } from '~/utils/agendaDividendos'

defineProps<{
  rotulo: string
  trilha: { rotulo: string, to?: string }[]
  titulo: string
  /** a troca de mês (Novembro · Dezembro · Janeiro); o atual não é link */
  meses: { rotulo: string, to: string, atual: boolean }[]
  topo: TopoAgenda
  /** o dia da leitura dos avisos da B3 ('YYYY-MM-DD'): "Atualizado em dd/mm/aaaa" sob o H1 (revisão de SEO, 10/12/2026) */
  atualizado?: string
}>()

const { perfil } = useMoldura()
const fmt = new Intl.NumberFormat('pt-BR')
</script>

<template>
  <NuAzul :rotulo="rotulo" :encaixe="false" topo-no-celular>
    <template #linha-topo>
      <nav aria-label="Você está em" class="aga__trilha">
        <template v-for="(p, i) in trilha" :key="p.rotulo">
          <svg v-if="i > 0" class="aga__sep" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 7l5 5-5 5" /></svg>
          <NuxtLink v-if="p.to" :to="p.to">{{ p.rotulo }}</NuxtLink>
          <span v-else aria-current="page" class="aga__aqui">{{ p.rotulo }}</span>
        </template>
      </nav>
    </template>
    <template v-if="perfil === 'visitante'" #acoes>
      <NuxtLink to="/login" class="naz-botao">Entrar</NuxtLink>
      <NuxtLink to="/assinar?quiz=1&de=topo" class="naz-botao naz-botao--branco">Criar conta grátis</NuxtLink>
    </template>

    <div class="aga__cabeca">
      <div class="aga__titulos">
        <h1 class="aga__h1 nu-t4-in">{{ titulo }}</h1>
        <p v-if="atualizado" class="aga__atualizado nu-t4-in">Atualizado em <time :datetime="atualizado">{{ dataBrAgenda(atualizado) }}</time>, com os avisos de proventos da B3.</p>
      </div>
      <nav v-if="meses.length > 1" class="aga__meses" aria-label="Mês da agenda">
        <template v-for="m in meses" :key="m.to">
          <span v-if="m.atual" class="aga__mes aga__mes--atual" aria-current="page">{{ m.rotulo }}</span>
          <NuxtLink v-else :to="m.to" class="aga__mes">{{ m.rotulo }}</NuxtLink>
        </template>
      </nav>
    </div>

    <div class="aga__numero-linha">
      <NuAzulNumero tag="p" :valor="fmt.format(topo.numero)" :rotulo="`${fmt.format(topo.numero)} ${topo.frase[0]} ${topo.frase[1]}`" class="aga__numero" />
      <p class="aga__frase nu-t4-in" style="animation-delay: .45s" aria-hidden="true">{{ topo.frase[0] }}<br>{{ topo.frase[1] }}</p>
    </div>

    <div v-if="topo.barras.length" class="aga__barras" role="img" :aria-label="topo.rotulo" :style="{ '--aga-n': topo.barras.length }">
      <div class="aga__colunas">
        <div v-for="(b, i) in topo.barras" :key="b.chave" class="aga__col">
          <span class="aga__n" :class="{ 'aga__n--destaque': b.destaque }" :style="{ animationDelay: `${0.9 + i * 0.09}s` }">{{ fmt.format(b.n) }}</span>
          <span
            class="aga__barra" :class="b.destaque ? 'aga__barra--destaque' : ''"
            :style="{ '--h': `${b.altura}px`, animationDelay: b.destaque ? '.6s' : `${0.64 + i * 0.09}s` }"
          />
        </div>
      </div>
      <div class="aga__regua" />
      <div class="aga__rotulos">
        <span v-for="b in topo.barras" :key="b.chave" class="aga__rotulo" :class="{ 'aga__rotulo--destaque': b.destaque }">
          <span>{{ b.rotulo }}</span>
          <span v-if="b.selo" class="aga__selo">{{ b.selo }}</span>
        </span>
      </div>
    </div>

    <nav v-if="meses.length > 1" class="aga__meses aga__meses--cel" aria-label="Mês da agenda no celular">
      <template v-for="m in meses" :key="m.to">
        <span v-if="m.atual" class="aga__mes aga__mes--atual" aria-current="page">{{ m.rotulo }}</span>
        <NuxtLink v-else :to="m.to" class="aga__mes">{{ m.rotulo }}</NuxtLink>
      </template>
    </nav>
  </NuAzul>
</template>

<style scoped>
.aga__trilha { display: flex; align-items: center; gap: 4px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); }
.aga__sep { flex: none; color: var(--nu-blue-soft); }
.aga__aqui { color: var(--nu-white); }

.aga__cabeca { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 22px; }
.aga__h1 { margin: 0; font-size: 18px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); letter-spacing: -0.005em; line-height: 1.3; }
.aga__titulos { min-width: 0; }
.aga__atualizado { margin: 4px 0 0; font-size: 14px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); line-height: 1.4; }

.aga__meses {
  display: flex; gap: 2px; padding: 3px; border-radius: var(--nu-r-pill); flex: none;
  background: color-mix(in srgb, var(--nu-white) 12%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nu-white) 22%, transparent);
}
.aga__meses--cel { display: none; }
.aga__mes {
  display: inline-flex; align-items: center; height: 34px; padding: 0 14px; border-radius: var(--nu-r-pill);
  color: var(--nu-white); font-size: 13.5px; font-weight: var(--nu-w-forte); white-space: nowrap; text-decoration: none;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor);
}
a.aga__mes:hover { background: color-mix(in srgb, var(--nu-white) 16%, transparent); }
a.aga__mes:focus-visible { outline: 2px solid var(--nu-white); outline-offset: 1px; }
.aga__mes--atual { padding: 0 16px; background: var(--nu-white); color: var(--nu-ink); box-shadow: var(--nu-azul-sombra-etiqueta); }

.aga__numero-linha { display: flex; align-items: flex-end; gap: 36px; margin-top: 14px; }
.aga__numero { margin-left: -6px; }
.aga__numero.nan { font-size: clamp(72px, 9.4vw, 136px); font-weight: var(--nu-w-medio); }
.aga__frase { margin: 0; padding-bottom: 4px; font-size: 30px; font-weight: var(--nu-w-medio); letter-spacing: -0.025em; line-height: 1.15; }

.aga__barras { display: flex; flex-direction: column; margin-top: 24px; }
.aga__colunas { display: grid; grid-template-columns: repeat(var(--aga-n), minmax(0, 1fr)); gap: 20px; align-items: end; height: 126px; }
.aga__col { display: flex; flex-direction: column; justify-content: flex-end; gap: 8px; min-width: 0; }
.aga__n { font-size: 22px; font-weight: var(--nu-w-medio); letter-spacing: -0.02em; line-height: 1; animation: nu-t4pop .5s cubic-bezier(.2, .8, .2, 1) both; }
.aga__n--destaque { font-size: 26px; font-weight: var(--nu-w-forte); }
.aga__barra {
  display: block; height: var(--h); border-radius: 14px 14px 4px 4px; transform-origin: 50% 100%;
  background: linear-gradient(180deg, color-mix(in srgb, var(--nu-white) 30%, transparent) 0%, color-mix(in srgb, var(--nu-white) 16%, transparent) 100%);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--nu-white) 22%, transparent);
  animation: aga-cresce .9s cubic-bezier(.2, .8, .2, 1) both;
}
.aga__barra--destaque {
  background: linear-gradient(180deg, var(--nu-white) 0%, var(--nu-blue-on-blue) 100%); box-shadow: none;
  animation: aga-cresce .9s cubic-bezier(.2, .8, .2, 1) both, aga-halo 3.2s ease-in-out 2s infinite;
}
.aga__regua { height: 1px; background: color-mix(in srgb, var(--nu-white) 35%, transparent); transform-origin: 0 50%; animation: aga-regua 1.3s cubic-bezier(.2, .8, .2, 1) .7s both; }
.aga__rotulos { display: grid; grid-template-columns: repeat(var(--aga-n), minmax(0, 1fr)); gap: 20px; margin-top: 10px; }
.aga__rotulo { display: flex; align-items: center; gap: 8px; min-height: 22px; font-size: 14px; font-weight: var(--nu-w-medio); color: var(--nu-azul-apoio); white-space: nowrap; }
.aga__rotulo--destaque { color: var(--nu-white); font-weight: var(--nu-w-forte); }
.aga__selo {
  display: inline-flex; align-items: center; height: 22px; padding: 0 9px; border-radius: var(--nu-r-pill);
  background: var(--nu-white); color: var(--nu-blue-text); font-size: 12px; font-weight: var(--nu-w-forte);
}

@keyframes aga-cresce { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@keyframes aga-regua { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes aga-halo {
  0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--nu-white) 0%, transparent), var(--nu-azul-sombra-chamada); }
  50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--nu-white) 10%, transparent), var(--nu-azul-sombra-chamada); }
}

@media (max-width: 1023px) {
  .aga__trilha { font-size: 13px; }
  .aga__cabeca { margin-top: 10px; }
  .aga__h1 { font-size: 14px; }
  .aga__atualizado { font-size: 12.5px; }
  .aga__cabeca .aga__meses { display: none; }
  .aga__meses--cel { display: flex; align-self: flex-start; margin-top: 20px; }
  .aga__numero-linha { flex-direction: column; align-items: flex-start; gap: 8px; margin-top: 8px; }
  .aga__numero { margin-left: -3px; }
  .aga__frase { font-size: 20px; line-height: 1.2; padding-bottom: 0; }
  .aga__barras { margin-top: 18px; }
  .aga__colunas { gap: 8px; height: 100px; }
  .aga__barra { height: calc(var(--h) * .72); }
  .aga__rotulos { gap: 8px; }
  .aga__n { font-size: 17px; }
  .aga__n--destaque { font-size: 20px; }
  .aga__rotulo { flex-direction: column; align-items: flex-start; gap: 2px; font-size: 11.5px; }
  .aga__selo { height: auto; padding: 0; background: none; color: var(--nu-white); font-size: 11.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .aga__n, .aga__barra, .aga__barra--destaque, .aga__regua { animation: none; }
}
</style>
