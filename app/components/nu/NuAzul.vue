<script setup lang="ts">
/**
 * NuAzul: o topo azul de borda a borda da moldura nova (07/12/2026, n_T5:
 * "o azul vira o topo da página, do alto até a conversa e da lateral até a
 * borda direita; a data e os botões do topo passam para dentro dele").
 *
 *   <NuAzul rotulo="O seu dia">
 *     <template #acoes><button class="naz-botao">Esconder valores</button></template>
 *     <template #chamada>Oi, André. Hoje a sua carteira subiu</template>
 *     <template #numero><NuAzulNumero tag="h1" sinal="+" tom="alta" moeda="R$" valor="437,17" rotulo="subiu R$ 437,17" /></template>
 *     <template #lado>…</template>
 *     <template #linha><NuAzulLinha :serie="serie" :marcas="marcas" inicio="10h" fim="Fechou às 17h" rotulo="…" /></template>
 *   </NuAzul>
 *   <NuConversa encaixada />
 *
 * Props
 *   rotulo    o aria-label da seção (ex.: "O seu dia", "A bolsa hoje")
 *   linha     o texto da linha de cima, à esquerda. Padrão: a linha do pregão
 *             ("Sexta, 4 de dezembro. Pregão fechado.", useLinhaDoPregao);
 *             false tira; num slot #linha-topo vai o que for (a trilha "Rankings › DY")
 *   encaixe   reserva no pé o espaço onde a NuConversa encaixada sobe (padrão true)
 *   compacto  sem a linha do dia: o pé fica mais curto (A1Ativo e ZPrecoTeto têm conteúdo próprio)
 *   topoNoCelular  mantém a linha de cima no celular (padrão: some, como no
 *             ZHomeLogada_cel; os botões dela moram no topo fino da moldura)
 *   acoesNoCelular mantém a linha de cima E o #acoes no celular (K1Carteira_cel:
 *             o título e os botões na mesma linha, logo abaixo do topo fino)
 *
 * Slots: linha-topo, acoes, chamada, numero, lado, default (depois do número,
 * dentro da coluna), linha (a linha do dia, de borda a borda).
 * Os botões do slot #acoes usam a classe global .naz-botao (fantasma sobre o
 * azul) ou .naz-botao--branco (a chamada branca), definidas aqui.
 *
 * Tudo sai no HTML do servidor; as entradas são CSS (base.css, .nu-t4-*) e
 * param com prefers-reduced-motion. No celular o azul sobe até o topo (o topo
 * fino da moldura vai por cima dele, em branco) quando a página declara
 * definePageMeta({ azul: true }).
 */
withDefaults(defineProps<{
  rotulo: string
  linha?: string | false
  encaixe?: boolean
  compacto?: boolean
  topoNoCelular?: boolean
  acoesNoCelular?: boolean
}>(), { linha: undefined, encaixe: true, compacto: false, topoNoCelular: false, acoesNoCelular: false })

const linhaDoPregao = useLinhaDoPregao()
</script>

<template>
  <section class="naz" :class="{ 'naz--encaixe': encaixe, 'naz--compacto': compacto }" :aria-label="rotulo">
    <div aria-hidden="true" class="naz__brilho naz__brilho--um nu-t4-glow" />
    <div aria-hidden="true" class="naz__brilho naz__brilho--dois nu-t4-glow" />
    <div class="naz__dentro">
      <header v-if="linha !== false || $slots['linha-topo'] || $slots.acoes" class="naz__topo" :class="{ 'naz__topo--cel': topoNoCelular || acoesNoCelular, 'naz__topo--acoes': acoesNoCelular }">
        <div class="naz__data">
          <slot name="linha-topo">{{ linha ?? linhaDoPregao }}</slot>
        </div>
        <div v-if="$slots.acoes" class="naz__acoes"><slot name="acoes" /></div>
      </header>
      <p v-if="$slots.chamada" class="naz__chamada nu-t4-in"><slot name="chamada" /></p>
      <div v-if="$slots.numero || $slots.lado" class="naz__linha-numero">
        <div v-if="$slots.numero" class="naz__numero"><slot name="numero" /></div>
        <div v-if="$slots.lado" class="naz__lado nu-t4-in" style="animation-delay: .45s"><slot name="lado" /></div>
      </div>
      <slot />
    </div>
    <div v-if="$slots.linha" class="naz__dia"><slot name="linha" /></div>
    <div v-if="encaixe" class="naz__pe" aria-hidden="true" />
  </section>
</template>

<style scoped>
.naz {
  /* a margem da coluna dentro do azul: 48px no computador (o quadro), 20 no celular */
  --naz-g: max(20px, min(48px, calc((100% - 1080px) / 2)));
  position: relative; z-index: 1; overflow: hidden; color: var(--nu-white); background: var(--nu-azul-fundo);
  padding-top: var(--nmo-sobre-azul, 0px);
}
.naz__brilho { position: absolute; border-radius: 999px; pointer-events: none; background: var(--nu-azul-brilho); }
.naz__brilho--um { right: -120px; top: -230px; width: 700px; height: 520px; }
.naz__brilho--dois { left: -160px; bottom: -240px; width: 560px; height: 400px; animation-delay: -3s; }
.naz__dentro { position: relative; container-type: inline-size; display: flex; flex-direction: column; padding: 28px var(--naz-g) 0; }
.naz__topo { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 40px; }
.naz__data { font-size: 14px; color: var(--nu-azul-apoio); min-width: 0; }
.naz__data :deep(a) { color: var(--nu-azul-apoio); border-radius: 6px; }
.naz__data :deep(a:hover) { color: var(--nu-white); }
.naz__data :deep(a:focus-visible) { outline: 2px solid var(--nu-white); outline-offset: 2px; }
.naz__acoes { display: flex; align-items: center; gap: 10px; flex: none; }
.naz__chamada { margin: 30px 0 0; font-size: 18px; font-weight: var(--nu-w-texto); color: var(--nu-azul-apoio); letter-spacing: -0.005em; }
.naz__linha-numero { display: flex; align-items: flex-end; gap: 44px; margin-top: 18px; }
.naz__numero { min-width: 0; }
.naz__lado { padding-bottom: 14px; min-width: 0; }
.naz__dia { position: relative; margin-top: 40px; }
.naz__pe { height: 64px; }
.naz--compacto .naz__pe { height: 88px; }
.naz:not(.naz--encaixe) { padding-bottom: 40px; }

/* os botões que moram no #acoes (fora do escopo: vêm do slot) */
.naz :slotted(.naz-botao), .naz :deep(.naz-botao) {
  display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 16px; border-radius: var(--nu-r-pill);
  border: 1px solid var(--nu-azul-botao-fio); background: var(--nu-azul-botao); color: var(--nu-white);
  font: inherit; font-size: 14px; font-weight: var(--nu-w-medio); white-space: nowrap; cursor: pointer;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), transform var(--nu-dur-rapida) var(--nu-ease-saida);
}
.naz :deep(.naz-botao:hover) { background: var(--nu-azul-botao-hover); color: var(--nu-white); }
.naz :deep(.naz-botao:active) { transform: scale(.97); }
.naz :deep(.naz-botao:focus-visible) { outline: 3px solid var(--nu-white); outline-offset: 2px; }
.naz :deep(.naz-botao--branco) { border-color: transparent; background: var(--nu-white); color: var(--nu-ink); box-shadow: 0 10px 24px -12px rgba(8, 24, 90, .6); }
.naz :deep(.naz-botao--branco:hover) { background: var(--nu-blue-on-blue); color: var(--nu-ink); }

@media (max-width: 1023px) {
  .naz__dentro { padding-top: 8px; }
  .naz__topo { display: none; }
  .naz__topo--cel { display: flex; min-height: 0; }
  .naz__topo--cel .naz__acoes { display: none; }
  .naz__topo--acoes { gap: 8px; min-height: 36px; }
  .naz__topo--acoes .naz__acoes { display: flex; gap: 6px; }
  .naz__topo--acoes :deep(.naz-botao) { height: 36px; font-size: 13px; padding: 0 12px; gap: 7px; }
  .naz__chamada { margin-top: 12px; font-size: 14px; line-height: 1.3; }
  .naz__linha-numero { flex-direction: column; align-items: flex-start; gap: 12px; margin-top: 16px; }
  .naz__lado { padding-bottom: 0; }
  .naz__pe { height: 44px; }
  .naz--compacto .naz__pe { height: 56px; }
}
</style>
