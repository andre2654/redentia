import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst: 'Cinco indicadores valem até dez pontos.',
  methodologyIntro: ['Cada condição atendida vale dois pontos. Um indicador ausente não soma pontos.'],
  methodologySteps: [
    { title: 'Renda', body: 'Dividend yield de pelo menos 4%.' },
    { title: 'Rentabilidade', body: 'Retorno sobre o patrimônio (ROE) de pelo menos 15%.' },
    { title: 'Margem', body: 'Margem líquida de pelo menos 10%.' },
    { title: 'Preço', body: 'Preço sobre lucro (P/L) entre 5 e 20, incluindo os extremos.' },
    { title: 'Dívida', body: 'Dívida líquida de até 1,5 vez o patrimônio líquido.' },
  ],
  educationalSections: [{
    h2: 'Como interpretar a nota?',
    paragraphs: ['Uma nota 8 indica que a empresa atingiu quatro dos cinco critérios. A lista mostra empresas que pontuaram e desempata pelo maior valor de mercado.'],
  }],
  crossLinks: [
    {
      title: 'Calculadora de Dividend Yield',
      desc: 'Simule o DY real de qualquer ação ou FII.',
      href: '/calculadora/dividend-yield',
    },
    {
      title: 'Calculadora de Preço Teto',
      desc: 'Calcule o preço justo de uma ação por Graham e Bazin.',
      href: '/calculadora/preco-teto',
    },
    {
      title: 'Simulador de Ações',
      desc: 'Projete retorno total de uma carteira ao longo do tempo.',
      href: '/calculadora/acoes',
    },
    {
      title: 'Outros rankings',
      desc: 'Veja todos os rankings disponíveis na Aportou.',
      href: '/rankings',
    },
  ],
  faqItems: [
    { q: 'Uma nota 10 garante retorno?', a: 'A nota 10 indica que os cinco critérios foram atendidos com os dados disponíveis. Ela não prevê a rentabilidade da ação.' },
    { q: 'O histórico de dividendos entra na nota?', a: 'O cálculo usa o dividend yield. A regularidade dos pagamentos ao longo dos anos fica fora da pontuação.' },
  ],
}

export default copy
