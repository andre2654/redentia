/**
 * O que a pessoa digitou antes de a página acordar. Num celular lento o campo já
 * aceita texto enquanto o script desce, e o Vue apaga tudo ao assumir a página:
 * aqui o valor é lido antes e devolvido depois, com o HTML do servidor intacto.
 */
export function useDigitadoAntes(id: string, texto: Ref<string>) {
  if (!useNuxtApp().isHydrating) return
  let antes = ''
  onBeforeMount(() => { antes = (document.getElementById(id) as HTMLInputElement | null)?.value ?? '' })
  onMounted(() => { if (antes) texto.value = antes })
}
