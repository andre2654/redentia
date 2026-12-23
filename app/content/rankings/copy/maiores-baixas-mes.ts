/**
 * Copy do /ranking/maiores-baixas-mes — adaptada da página dedicada
 * da Redentia antiga (Frontend/app/pages/ranking/maiores-baixas-mes.vue),
 * A abertura usa um exemplo curto da métrica na Aportou.
 * Em 23/12/2026 o texto passou a dizer o que a lista é e como ler uma queda,
 * sem falar em oportunidade nem em ponto de entrada.
 * Links re-mapeados: /ranking (hub) → /rankings · demais mantidos.
 * NOTA de flattening (limites do modelo RankingCopy):
 * h3 usa a variante { h3 } e a lista "Como usar este ranking" a variante
 * { ul }; tabela de setores, cards comparativos e glossário <dl> viraram
 * parágrafos "Título: texto" (texto das células/itens verbatim).
 * CrossLink 'Calendário de Dividendos' REMOVIDO: /dividendos/calendario
 * não existe no Nu.
 */
import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst:
    'As 50 ações, FIIs e BDRs que mais caíram na B3 nos últimos 30 dias, da maior para a menor queda. A lista mostra quanto o preço mudou, não o motivo. A queda pode ser um susto passageiro ou uma armadilha de valor, quando a empresa piorou de verdade. Os balanços e as notícias ajudam a separar um caso do outro.',

  educationalSections: [
    {
      h2: 'Como a queda é calculada?',
      paragraphs: [
        'Se um ativo passou de R$ 25 para R$ 20 em 30 dias, a queda foi de 20%. A conta usa o preço inicial como base.',
        'Para voltar de R$ 20 a R$ 25, seria necessária uma alta de 25%. O valor de partida mudou.',
      ],
    },
    {
      h2: 'Setores Mais Resilientes em Momentos de Stress',
      paragraphs: [
        'Em ciclos de queda do Ibovespa, nem todos os setores caem na mesma intensidade. Setores defensivos (consumo básico, energia regulada, saneamento) tendem a cair menos por terem demanda inelástica e fluxo de caixa mais previsível. Já setores cíclicos (commodities, varejo discricionário, tech) sofrem mais em recessão. A tabela abaixo mostra padrões clássicos de comportamento setorial em quedas na B3.',
        'Defensivas: Caem menos (demanda inelástica). Tickers exemplo: ABEV3, NTCO3, EGIE3.',
        'Saneamento: Resiliente (regulado, demanda estável). Tickers exemplo: SBSP3.',
        'Bancos: Caem com aumento de inadimplência. Tickers exemplo: ITUB4, BBDC4, BBAS3.',
        'Commodities: Voláteis (sensíveis a ciclo global). Tickers exemplo: VALE3, PETR4.',
        'Varejo discricionário: Caem mais em recessão (consumo cai). Tickers exemplo: MGLU3, AMER3.',
        'Tech: Volátil, sensível a juros (duration alta). Tickers exemplo: TOTS3, LWSA3.',
      ],
    },
    {
      h2: 'Queda Passageira ou Armadilha de Valor (Value Trap)?',
      paragraphs: [
        'Duas quedas iguais na lista podem ter causas opostas. Em uma, o preço cai por um susto e o negócio segue o mesmo. Na outra, o preço acompanha uma empresa que está piorando. No dia da queda as duas se parecem: a cotação caiu e o P/L ficou mais baixo. A diferença aparece nos balanços.',
        'Queda passageira: Vem de um evento de curto prazo (notícia ruim, crise do setor, ciclo da economia). Sinais: receita estável ou crescente, margens preservadas, dívida sob controle e P/L abaixo do histórico sem piora no lucro.',
        'Armadilha de valor (value trap): Acompanha uma piora de verdade no negócio (perda de mercado, problema regulatório, mudança de hábito do consumidor, tecnologia nova). Sinais: receita caindo de forma consistente, margem menor, dívida crescente e dividendo em queda. Nesse caso, o P/L baixo só reflete um lucro que o mercado espera ver menor.',
      ],
    },
    {
      h2: 'Stop Loss, Suporte e Resistência: Análise Técnica em Quedas',
      paragraphs: [
        'A análise técnica descreve o caminho do preço no gráfico. Não é sinal de compra nem de venda e não diz por que a ação caiu. Em uma queda, três termos aparecem muito.',
        'Suporte: preço onde a ação encontra demanda (compradores aparecem). Em tendências de queda, o rompimento de um suporte importante costuma acelerar a queda.',
        'Resistência: preço onde a ação encontra oferta (vendedores aparecem). Em recuperações, a quebra de uma resistência confirma reversão de tendência.',
        'Stop loss: ordem automática de venda para limitar perdas. Geralmente posicionada 5-10% abaixo do preço de entrada, ajustada conforme volatilidade do ativo (ATR).',
        'Suporte e resistência saem de preços passados. Os dois podem ser rompidos a qualquer momento.',
      ],
    },
    {
      h2: 'Comparativo com Ibovespa',
      paragraphs: [
        'Comparar a queda de uma ação com o movimento do Ibovespa permite distinguir queda específica do ativo de queda macro do mercado todo. Quando o Ibov cai 5% e uma ação cai 15%, há problema específico (não é apenas beta de mercado), pode ser resultado fraco, mudança regulatória negativa, perda de cliente importante. Quando o Ibov cai 5% e a ação cai 6%, a ação está apenas acompanhando o índice, provavelmente sem catalisador próprio.',
        'Use o ranking para distinguir queda específica de queda macro. Se múltiplas ações do mesmo setor caem juntas, é setorial. Se apenas uma cai isoladamente, há catalisador específico que merece investigação antes de qualquer decisão.',
      ],
    },
    {
      h2: 'Glossário Rápido',
      paragraphs: [
        'Value Trap (armadilha de valor): Ação que parece barata pelo múltiplo (P/L baixo), mas continua caindo porque os fundamentos estão se deteriorando.',
        'Stop Loss: Ordem automática de venda para limitar perdas, geralmente posicionada 5-10% abaixo do preço de entrada.',
        'Suporte / Resistência: Suporte é zona onde aparecem compradores (preço para de cair); resistência é onde aparecem vendedores (preço para de subir).',
        'Correção de mercado: Queda entre 10% e 20% no índice principal (Ibovespa). Acontece historicamente 1-2 vezes por ano e é considerada parte normal do ciclo.',
        'Bear Market: Queda acima de 20% no índice principal a partir do topo recente, caracterizando ciclo de baixa prolongado (meses ou anos).',
        'Drawdown: Diferença entre o pico anterior e o vale atual de um ativo ou carteira. Mede a maior queda já enfrentada.',
        'Catalisador negativo: Evento específico que derruba o preço: resultado abaixo do esperado, processo judicial, perda de contrato importante, mudança regulatória.',
      ],
    },
  ],

  crossLinks: [
    {
      title: 'Maiores Altas do Mês',
      desc: 'As 50 ações e FIIs com maior alta nos últimos 30 dias.',
      href: '/ranking/maiores-altas-mes',
    },
    {
      title: 'Maiores Dividend Yields',
      desc: 'Ações e FIIs com maior DY dos últimos 12 meses.',
      href: '/ranking/maiores-dividend-yield',
    },
    // 'Calendário de Dividendos' (/dividendos/calendario) REMOVIDO:
    // a página não existe no Nu (re-add quando existir).
    {
      title: 'Todos os Rankings',
      desc: 'Lista completa de rankings da Aportou.',
      href: '/rankings',
    },
  ],

  faqItems: [
    {
      q: 'O que é uma armadilha de valor (value trap)?',
      a: 'É uma ação que parece barata pelo múltiplo (P/L baixo, dividend yield alto), mas continua caindo porque os fundamentos estão se deteriorando estruturalmente. O investidor entra atraído pelo "preço barato", mas o preço continua caindo porque a empresa está perdendo valor de verdade. Comum em setores em disrupção ou empresas com problemas de gestão.',
    },
    {
      q: 'Como diferenciar uma queda passageira de uma armadilha de valor?',
      a: 'Na queda passageira, o motivo é de curto prazo (notícia ruim, ciclo da economia) e o negócio segue igual: receita estável ou crescente e margens preservadas. Na armadilha de valor, a empresa piora: receita caindo de forma consistente, margens menores, perda de mercado e dívida crescente. Os balanços dos últimos 4 a 8 trimestres ajudam a separar os dois casos.',
    },
    {
      q: 'Devo comprar a ação que mais caiu?',
      a: 'A queda sozinha não responde. Ela diz quanto o preço mudou em 30 dias, não se a empresa melhorou ou piorou. Uma ação que já caiu muito pode continuar caindo. O motivo está nas notícias e nos balanços. Este ranking é um ponto de partida para a pesquisa, não um sinal de compra nem de venda.',
    },
    {
      q: 'O que é stop loss e como definir?',
      a: 'Stop loss é uma ordem automática que vende a ação se ela cair além de um limite predefinido (ex: 10% abaixo do preço de compra). Limita o prejuízo em caso de erro de tese ou movimento adverso. O nível ideal depende da volatilidade do ativo (use ATR), do horizonte de investimento e do tamanho da posição na carteira.',
    },
    {
      q: 'Quando o mercado entra em correção?',
      a: 'Queda entre 10% e 20% no Ibovespa caracteriza correção de mercado. Acima de 20% a partir do topo recente, é classificado como bear market (mercado urso). Historicamente, correções de 10%+ acontecem 1-2 vezes por ano e fazem parte do ciclo normal. Bear markets acontecem a cada 5-7 anos em média no Brasil.',
    },
  ],
}

export default copy
