<script setup lang="ts">
/**
 * NuCodigo: o bloco de código (segunda passada, 08/12/2026): o endpoint do MCP,
 * a configuração do modal de conexão. O painel creme de dentro do cartão
 * (.nu-painel), mono 14px, uma linha que rola de lado (nunca quebra o host) e o
 * botão "Copiar" (contorno p, sem seta) que vira "Copiado" por 2s. No meio do
 * texto, a classe `.nu-codigo`.
 *
 *   <NuCodigo :linhas="['https://…/mcp']" rotulo="Endpoint" copiar />
 *
 * Props: linhas (string[]: cada uma numa linha), rotulo (o nome acima, 13px 600 cinza; e o
 * nome do bloco para o leitor de tela), copiar (o botão), texto (o que vai para a área de
 * transferência; padrão: as linhas juntas).
 */
const props = withDefaults(defineProps<{ linhas: string[]; rotulo?: string; copiar?: boolean; texto?: string }>(), { copiar: false })
const copiado = ref(false)
let t: ReturnType<typeof setTimeout> | undefined
async function copiarTexto() {
  try {
    await navigator.clipboard.writeText(props.texto ?? props.linhas.join('\n'))
    copiado.value = true
    clearTimeout(t)
    t = setTimeout(() => { copiado.value = false }, 2000)
  } catch { /* sem permissão: o texto segue à vista para copiar à mão */ }
}
onBeforeUnmount(() => clearTimeout(t))
</script>

<template>
  <figure class="ncd">
    <figcaption v-if="rotulo" class="ncd__rotulo">{{ rotulo }}</figcaption>
    <div class="ncd__painel nu-painel">
      <pre class="ncd__pre" tabindex="0" :aria-label="rotulo"><code>{{ linhas.join('\n') }}</code></pre>
      <NuBotaoSeta v-if="copiar" tamanho="p" variante="contorno" sem-seta class="ncd__copiar" @click="copiarTexto">
        <span aria-live="polite">{{ copiado ? 'Copiado' : 'Copiar' }}</span>
      </NuBotaoSeta>
    </div>
  </figure>
</template>

<style scoped>
.ncd { margin: 0; min-width: 0; }
.ncd__rotulo { margin-bottom: 8px; color: var(--nu-gray); font-size: 13px; font-weight: var(--nu-w-medio); }
.ncd__painel { display: flex; align-items: center; gap: 12px; padding: 8px 8px 8px 18px; min-width: 0; }
.ncd__pre {
  flex: 1; min-width: 0; margin: 0; padding: 8px 0; overflow-x: auto; scrollbar-width: none; white-space: pre;
  color: var(--nu-ink); font-family: ui-monospace, 'SF Mono', Menlo, monospace; font-size: 14px; line-height: 1.6;
}
.ncd__pre::-webkit-scrollbar { display: none; }
.ncd__pre:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; border-radius: 6px; }
.ncd__copiar { flex: none; align-self: flex-start; }
</style>
