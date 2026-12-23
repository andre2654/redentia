import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst: '',
  educationalSections: [
    {
      h2: 'Como ler o P/L?',
      paragraphs: [
        'Uma ação de R$ 30 com lucro de R$ 3 por ação tem P/L de 10. O preço equivale a dez vezes o lucro por ação.',
        'O indicador muda quando o preço ou o lucro muda. Ele não determina o prazo para recuperar o investimento.',
      ],
    },
    {
      h2: 'Como interpretar o ranking',
      paragraphs: [
        'O P/L típico do Ibovespa fica entre 8 e 15. Abaixo de 8, geralmente há um motivo: problema no setor, ciclo de baixa ou dúvida sobre a governança. Acima de 20, o mercado costuma esperar crescimento, como em tecnologia e varejo de luxo. Cada setor tem a própria média histórica.',
        'Petrobras com P/L de 4 em ciclo de petróleo alto é caso clássico: lucro recorde no momento, mas mercado precifica que o ciclo vai virar. Quando o petróleo cai, o lucro despenca e o P/L sobe abruptamente. Por isso P/L de empresa cíclica precisa ser olhado com horizonte longo, não snapshot.',
      ],
    },
    {
      h2: 'Atenção ao value trap',
      paragraphs: [
        'Value trap é uma ação com P/L baixo porque o lucro vai cair (não porque a ação está descontada). Sinais de alerta: setor em declínio estrutural, perda de market share, dívida crescente, queda de margem trimestre a trimestre, fuga de talentos, mudança regulatória.',
        'Um P/L baixo levanta perguntas: por que o preço está baixo? O lucro deve se manter? Como é o histórico de dividendos? Como é a gestão? O número sozinho é um ponto de partida para a pesquisa. A calculadora de preço teto faz as contas de Graham e Bazin para cada ação.',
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
      q: 'Qual P/L é considerado bom?',
      a: 'Depende do setor. Um P/L abaixo da média do setor pode querer dizer que a cotação caiu ou que o mercado espera um lucro menor. No agregado da bolsa brasileira, o P/L médio histórico fica em torno de 10 a 13. Acima de 20, o mercado costuma esperar crescimento, que pode ou não vir. O número sozinho não diz se a ação está barata e não é um sinal de compra nem de venda.',
    },
    {
      q: 'Por que bancos têm P/L tão baixo?',
      a: 'Bancos costumam ter P/L entre 5-10 no Brasil por uma combinação de fatores: lucro alto sobre capital, dividendo alto (mercado prefere recomprar com dividendos vs preço), alavancagem natural do negócio aumenta percepção de risco, e ciclo macro brasileiro sempre traz incerteza sobre inadimplência futura.',
    },
    {
      q: 'P/L negativo o que significa?',
      a: 'Quando a empresa teve prejuízo nos últimos 12 meses, o P/L matemático fica negativo. Nesses casos, o indicador perde utilidade. Pra empresas em prejuízo, use outros indicadores: P/Receita (price to sales), P/EBITDA, ou simplesmente projete cenários de retorno à lucratividade.',
    },
    {
      q: 'P/L 12 meses ou P/L projetado?',
      a: 'P/L 12 meses (TTM) é o histórico real, mais confiável. P/L projetado (forward) usa estimativa de analistas pro próximo ano, mais útil pra empresas em crescimento mas sujeito a erros de projeção. Use TTM como base e forward como complemento, nunca substituindo o histórico.',
    },
  ],
}

export default copy
