import type { ContextoDoChat } from './useChatPainel'
import { assuntoDaVisita, PERGUNTAS_DA_CARTEIRA, limparPerguntas } from '~/utils/jornadaAportou'

// Só o assunto da leitura. Nenhum saldo ou dado de posição entra no convite.
const assuntos: Record<string, { convite: string; titulo: string; perguntas: string[] }> = {
  hoje: {
    convite: 'Pergunte à Aportou', titulo: 'Sobre sua carteira',
    perguntas: ['Como foi meu último mês?', 'Qual banco concentra mais dinheiro?', 'Quanto vou receber este mês?'],
  },
  onde: {
    convite: 'Meus investimentos', titulo: 'Seus investimentos',
    perguntas: ['Onde estou mais concentrado?', 'Tenho o mesmo investimento em mais de um banco?'],
  },
  resultado: {
    convite: 'Sobre meu resultado', titulo: 'Seu resultado',
    perguntas: ['Quais investimentos mais contribuíram?', 'Quanto do crescimento veio de depósitos?'],
  },
  renda: {
    convite: 'Sobre minha renda', titulo: 'Sua renda',
    perguntas: ['Qual investimento mais me pagou?', 'Quais pagamentos estão previstos?'],
  },
  futuro: {
    convite: 'Sobre os cenários', titulo: 'Seu futuro',
    perguntas: ['O que mais pesa no cenário pessimista?', 'Como mudaria a projeção se eu reinvestisse minha renda?'],
  },
  imposto: {
    convite: 'Sobre meu imposto', titulo: 'Seu imposto',
    perguntas: ['Quais vendas preciso conferir?', 'Falta algum preço de compra?'],
  },
}

export function useAssuntoCarteira() {
  const secao = useState('carteira:assunto', () => '')
  const grafico = useState<ContextoDoChat | null>('carteira:grafico-em-leitura', () => null)
  const abertura = useState<{ pergunta: string; whatsapp: string } | null>('carteira:pergunta-inicial', () => null)
  const assunto = computed(() => {
    if (secao.value === 'hoje' && grafico.value) {
      const compara = grafico.value.id === 'leitura:retorno'
      return {
        convite: grafico.value.rotulo, titulo: 'Sobre o gráfico',
        perguntas: compara
          ? ['Como interpretar essa comparação?', 'Por que o retorno não inclui os depósitos?']
          : ['O que mudou nesse período?', 'Quanto veio dos meus aportes?'],
      }
    }
    const atual = assuntos[secao.value]
    if (!atual || secao.value !== 'hoje' || !abertura.value) return atual
    const primeira = abertura.value.pergunta
    const outras = primeira === PERGUNTAS_DA_CARTEIRA.proventos ? atual.perguntas.slice(0, 2) : atual.perguntas
    return { ...atual, perguntas: [primeira, ...outras].slice(0, 4) }
  })
  return { secao, assunto, abertura, grafico }
}

// A sugestão da visita acompanha a carteira até o campo flutuante e o WhatsApp do cabeçalho.
export function usePerguntaDaAbertura(mock: boolean) {
  const { abertura } = useAssuntoCarteira()
  const { variante, participando } = useTesteAportou('carteira')
  onMounted(() => {
    if (mock) return
    const tema = assuntoDaVisita()
    limparPerguntas()
    const pergunta = tema ? PERGUNTAS_DA_CARTEIRA[tema] : 'Minha carteira está concentrada demais?'
    watchEffect(() => {
      abertura.value = { pergunta, whatsapp: !participando.value || variante.value === 'sugestao' ? pergunta : '' }
    })
  })
  onBeforeUnmount(() => { abertura.value = null })
}

// O assunto do chat segue a seção em leitura, inclusive ao entrar por uma âncora.
export function useSecaoDaCarteira(secoes: ComputedRef<string[]>) {
  const { secao, grafico } = useAssuntoCarteira()
  let quadro = 0
  let tamanho: ResizeObserver | undefined
  function ler() {
    quadro = 0
    let atual = 'hoje'
    for (const id of secoes.value) {
      const bloco = document.getElementById(id)
      if (!bloco) continue
      const limite = id === 'onde' ? window.innerHeight * .45 : Math.min(240, window.innerHeight * .35)
      if (bloco.getBoundingClientRect().top <= limite) atual = id
    }
    if (atual !== 'hoje') grafico.value = null
    secao.value = atual
  }
  function agendar() {
    if (!quadro) quadro = requestAnimationFrame(ler)
  }
  onMounted(() => {
    tamanho = new ResizeObserver(agendar)
    document.querySelectorAll('.cvi .cmo__abertura, .cvi .cmo__conteudo').forEach(el => tamanho?.observe(el))
    window.addEventListener('scroll', agendar, { passive: true })
    window.addEventListener('resize', agendar)
    ler()
  })
  onBeforeUnmount(() => {
    tamanho?.disconnect()
    window.removeEventListener('scroll', agendar)
    window.removeEventListener('resize', agendar)
    cancelAnimationFrame(quadro)
    grafico.value = null
    secao.value = ''
  })
}
