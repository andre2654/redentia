import type { TemaCalculadora } from '~/utils/conversasCalculadoras'
import { linkDoWhatsapp } from '~/utils/converse'

export function usePreviaWhatsApp(assunto: Ref<'queda' | 'proventos' | 'indo'>) {
  const estado = ref<'inicio' | 'consultando' | 'pronto' | 'indisponivel'>('inicio')
  const aporteDisponivel = ref(false)
  const mensagens = ref<Partial<Record<typeof assunto.value | `calc-${TemaCalculadora}` | `rank-${string}`, string>>>({})
  const whatsapp = computed(() => {
    const mensagem = mensagens.value[assunto.value]
    return mensagem ? linkDoWhatsapp(undefined, mensagem) : null
  })
  // Uma ação explícita consulta o canal. A abertura continua estática e independe da API.
  async function consultar() {
    if (estado.value === 'consultando') return
    mensagens.value = {}
    aporteDisponivel.value = false
    estado.value = 'consultando'
    try {
      const r = await $fetch<{ perguntas: typeof mensagens.value; aporte_carteira?: boolean }>('/api/whatsapp/previa', { timeout: 3500, retry: 0 })
      aporteDisponivel.value = r.aporte_carteira === true
      mensagens.value = r.perguntas ?? {}
      estado.value = whatsapp.value ? 'pronto' : 'indisponivel'
    } catch { estado.value = 'indisponivel' }
  }
  function linkCalculadora(tema: TemaCalculadora) {
    const pergunta = mensagens.value[`calc-${tema}`]
    return pergunta ? linkDoWhatsapp(undefined, pergunta) : null
  }
  function linkRanking(canal: `rank-${string}` | `calc-${TemaCalculadora}`) {
    const pergunta = mensagens.value[canal]
    return pergunta ? linkDoWhatsapp(undefined, pergunta) : null
  }
  return { estado, consultar, whatsapp, aporteDisponivel, linkCalculadora, linkRanking }
}
