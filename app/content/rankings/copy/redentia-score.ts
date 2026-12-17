import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst: '',
  methodologyIntro: ['O Aportou Score vai de 0 a 100. Cada uma das 15 listas tem o mesmo peso.'],
  methodologySteps: [
    { title: 'Posições', body: 'Contamos as 50 primeiras posições de cada lista. Ficar de fora vale zero naquela lista.' },
    { title: 'Pontos', body: 'O peso da posição é elevado ao quadrado. O 1º lugar vale 1 ponto, o 2º vale 0,9604 e o 50º vale 0,0004.' },
    { title: 'Nota', body: 'Somamos os pontos, dividimos por 15 e multiplicamos por 100. A nota exibida é arredondada.' },
  ],
  methodologyFormula: 'Pontos por lista = ((51 − posição) ÷ 50)²',
  educationalSections: [{
    h2: 'Quais listas entram na nota?',
    paragraphs: [
      'Entram valor de mercado, dividend yield, descontos de Graham e Bazin, margem líquida, buy and hold, ROE, P/L, caixa, crescimento da receita e do lucro, potencial de valorização e histórico sem prejuízo.',
      'Outras duas listas ordenam por valor de mercado. Uma seleciona empresas com preço sobre vendas (P/S) acima de 0 e abaixo de 5. A outra exige margem líquida acima de 5%.',
    ],
  }],
  crossLinks: [],
  faqItems: [
    { q: 'Como comparar duas notas parecidas?', a: 'Abra as posições de cada empresa. Uma pode se destacar em poucas listas e a outra aparecer em várias, com posições mais baixas.' },
    { q: 'O que significa uma nota de 70?', a: 'A empresa acumulou aproximadamente 70% dos pontos possíveis. O número não indica probabilidade de ganho nem retorno esperado.' },
  ],
}

export default copy
