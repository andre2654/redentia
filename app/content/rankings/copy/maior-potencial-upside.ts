import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst: '',
  educationalSections: [
    {
      h2: 'De onde vem o percentual?',
      paragraphs: [
        'Imagine que Graham indique R$ 24 e Bazin, R$ 26. A média é R$ 25. Com a ação a R$ 20, a diferença é de 25% sobre a cotação.',
        'É uma comparação entre valores calculados e o preço de mercado. A fórmula não prevê quanto a ação vai render.',
      ],
    },
    {
      h2: 'Como interpretar o ranking',
      paragraphs: [
        'Um upside de 50% quer dizer que o valor da conta está 50% acima da cotação. Não quer dizer que a ação vai subir 50%. Acima de 100%, a cotação é menor do que a metade do valor calculado. A distância entre o valor da conta e a cotação também é chamada de margem de segurança.',
        'A distância pode existir porque a cotação caiu ou porque o mercado já espera algo que as fórmulas não enxergam: perda de competitividade, mudança de regra, problema no setor. A lista não diz qual é o caso.',
      ],
    },
    {
      h2: 'Limitações',
      paragraphs: [
        'A fórmula de Graham usa o lucro e o patrimônio por ação (LPA e VPA) dos últimos balanços, como se fossem estáveis. A de Bazin usa os dividendos de 12 meses. Um lucro fora do comum ou um dividendo extraordinário aumenta o valor da conta, mesmo que não se repita. Empresas com prejuízo ou sem dividendos não entram na lista.',
        'A cotação pode levar anos para chegar perto do valor da conta, ou nunca chegar, se a empresa piorar. O upside é um ponto de partida para a pesquisa, não uma garantia.',
      ],
    },
  ],
  crossLinks: [
    { title: 'Calculadora de Preço Teto', desc: 'Calcule o preço justo de uma ação por Graham e Bazin.', href: '/calculadora/preco-teto' },
    { title: 'Calculadora de Dividend Yield', desc: 'Simule o DY real de qualquer ação ou FII.', href: '/calculadora/dividend-yield' },
    { title: 'Simulador de Ações', desc: 'Projete retorno total de uma carteira ao longo do tempo.', href: '/calculadora/acoes' },
    { title: 'Outros rankings', desc: 'Veja todos os rankings disponíveis na Aportou.', href: '/rankings' },
  ],
  faqItems: [
    {
      q: 'Como o upside é calculado?',
      a: 'Combinamos as fórmulas de Graham (raiz de 22,5 × LPA × VPA) e Bazin (dividendo anual ÷ 6 por cento) pra estimar preço justo. Upside é a diferença percentual entre preço justo médio e preço atual. Quanto maior, mais "barata" a ação parece pelas metodologias clássicas de value.',
    },
    {
      q: 'Upside alto quer dizer que a ação está barata?',
      a: 'Não necessariamente. O percentual compara a cotação com o resultado de duas fórmulas. Ele pode ser alto porque o preço caiu mais do que o lucro ou porque o mercado já espera um lucro menor, a chamada armadilha de valor. O motivo está nos balanços, nas notícias e no setor. Este ranking é um ponto de partida para a pesquisa, não um sinal de compra nem de venda.',
    },
    {
      q: 'Quanto tempo leva para o upside se concretizar?',
      a: 'Não há prazo, e pode nunca acontecer. A diferença diminui quando a cotação sobe, mas também quando o lucro ou os dividendos caem e o valor da conta fica menor. No segundo caso, a ação pode sair da lista sem ter subido.',
    },
    {
      q: 'Como combinar este ranking com os outros?',
      a: 'Cada ranking olha para um lado da empresa. O de buy and hold dá pontos por dividend yield, ROE, margem líquida, P/L e dívida. O de ROE compara o lucro com o patrimônio. Uma empresa pode aparecer bem em um e mal em outro. Nenhum deles garante retorno, nem os três juntos.',
    },
  ],
}

export default copy
