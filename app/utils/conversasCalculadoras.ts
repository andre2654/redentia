// A prévia é fictícia. A pergunta de continuação vem da API apenas quando o
// canal público está habilitado. A mensagem pessoal não carrega valores do formulário.
export const conversasCalculadoras = {
  juros: {
    tema: 'indo', titulo: 'Aportes e rendimento',
    chamada: 'Quanto cresceu sem contar meus aportes?', beneficio: 'Separe o que você investiu do que a carteira rendeu.',
    pergunta: 'Meu saldo cresceu R$ 6 mil no ano. Quanto foi rendimento?', destaque: 'R$ 1.800 vieram dos investimentos.', detalhe: 'Os outros R$ 4.200 foram aportes. Não houve saques.',
    acao: 'Ver a divisão em %', pessoal: 'Quanto minha carteira cresceu nos últimos 12 meses? Separe aportes, saques e rendimentos com os dados disponíveis.',
  },
  aposentadoria: {
    tema: 'proventos', titulo: 'Renda da carteira',
    chamada: 'Quanto da minha renda já vem da carteira?', beneficio: 'Compare os proventos dos últimos 12 meses com sua meta mensal.',
    pergunta: 'Quero R$ 5 mil por mês. Quanto meus investimentos já pagam?', destaque: 'Em média, R$ 1.200 por mês.', detalhe: 'Você recebeu R$ 14.400 em 12 meses. Isso cobre 24% da meta.',
    acao: 'Ver quanto falta por ano', pessoal: 'Quanto recebi em proventos nos últimos 12 meses, somando meus bancos? Mostre a média por mês e pergunte minha meta de renda para comparar.',
  },
  meta: {
    tema: 'indo', titulo: 'Aporte mensal',
    chamada: 'Já invisto o suficiente por mês?', beneficio: 'Compare o aporte da simulação com o que você investe de verdade.',
    pergunta: 'Preciso investir R$ 800 por mês. Como estou indo?', destaque: 'Sua média foi de R$ 650.', detalhe: 'Nos últimos seis meses, você investiu R$ 3.900. Faltaram R$ 150 por mês.',
    acao: 'Ver a diferença em seis meses', pessoal: 'Qual foi minha média mensal de aportes nos últimos seis meses? Pergunte o valor mensal da minha simulação e compare os dois.',
  },
  plano: {
    tema: 'indo', titulo: 'Progresso da meta',
    chamada: 'Quanto falta para a minha meta?', beneficio: 'Some os investimentos dos bancos conectados e acompanhe seu progresso.',
    pergunta: 'Já passei da metade dos R$ 100 mil?', destaque: 'Sim, você chegou a 62%.', detalhe: 'São R$ 37 mil em um banco e R$ 25 mil no outro. Faltam R$ 38 mil.',
    acao: 'Simular mais 12 aportes', pessoal: 'Some meus investimentos nos bancos conectados e pergunte minha meta de patrimônio. Quanto já alcancei e quanto falta?',
  },
  cdb: {
    tema: 'risco', titulo: 'Por emissor',
    chamada: 'Quanto já tenho no mesmo emissor?', beneficio: 'Encontre títulos do mesmo banco em corretoras diferentes.',
    pergunta: 'Quanto já tenho em títulos do Banco A?', destaque: 'R$ 18 mil em duas corretoras.', detalhe: 'São R$ 12 mil em CDB e R$ 6 mil em LCI do mesmo emissor.',
    acao: 'Simular mais R$ 2 mil', pessoal: 'Agrupe meus CDBs, LCIs e LCAs por emissor, mesmo em corretoras diferentes. Mostre os totais e separe títulos sem emissor identificado.',
  },
  cdi: {
    tema: 'indo', titulo: 'Carteira e CDI',
    chamada: 'Minha carteira bateu o CDI?', beneficio: 'Compare o retorno dos seus bancos com o CDI no mesmo período.',
    pergunta: 'Minha carteira superou o CDI nos últimos 12 meses?', destaque: 'Sim, por 1,5 ponto percentual.', detalhe: 'A carteira rendeu 12,5% e o CDI, 11% no mesmo período.',
    acao: 'Converter em % do CDI', pessoal: 'Compare o retorno da minha carteira com o CDI nos últimos 12 meses, no mesmo período e sem contar aportes como rendimento.',
  },
  selic: {
    tema: 'risco', titulo: 'Exposição aos juros',
    chamada: 'Quanto da carteira acompanha os juros?', beneficio: 'Some os títulos ligados à Selic e ao CDI nos seus bancos.',
    pergunta: 'Quanto da minha carteira acompanha a Selic ou o CDI?', destaque: 'R$ 12 mil, ou 40% da carteira.', detalhe: 'São R$ 8 mil em Tesouro Selic e R$ 4 mil em CDBs ligados ao CDI.',
    acao: 'Ver o peso de cada grupo', pessoal: 'Quanto da minha carteira está em Tesouro Selic e títulos ligados ao CDI? Separe os valores e os pesos por indexador e sinalize o que não puder identificar.',
  },
  acoes: {
    tema: 'indo', titulo: 'Retorno por ativo',
    chamada: 'Quanto do meu ganho veio de proventos?', beneficio: 'Separe a variação dos preços dos proventos recebidos.',
    pergunta: 'De onde veio o ganho com as minhas ações no ano?', destaque: 'R$ 900 em valorização e R$ 300 em proventos.', detalhe: 'Somando os dois, você ganhou R$ 1.200 no período.',
    acao: 'Ver a parte dos proventos', pessoal: 'Quais ativos mais contribuíram para o retorno da minha carteira nos últimos 12 meses? Separe valorização e proventos recebidos.',
  },
  dy: {
    tema: 'proventos', titulo: 'Renda por ativo',
    chamada: 'Qual ativo mais me pagou dividendos?', beneficio: 'Compare o dinheiro recebido por ativo nos últimos 12 meses.',
    pergunta: 'Qual ação mais me pagou no último ano?', destaque: 'A ação A pagou R$ 720.', detalhe: 'A ação B pagou R$ 480. Juntas, elas renderam R$ 1.200 em dividendos.',
    acao: 'Ver a renda média mensal', pessoal: 'Quais ativos da minha carteira mais me pagaram proventos nos últimos 12 meses? Mostre o valor por ativo e o total recebido.',
  },
  ir: {
    tema: 'indo', titulo: 'Vendas do mês',
    chamada: 'Quais vendas fiz em cada corretora?', beneficio: 'Reúna as operações do mês para conferir suas notas de corretagem.',
    pergunta: 'Quanto vendi em ações no mês passado?', destaque: 'R$ 17 mil em duas corretoras.', detalhe: 'Foram R$ 10 mil em uma e R$ 7 mil na outra. Confira com as notas de corretagem.',
    acao: 'Conferir as três vendas', pessoal: 'Quais vendas de ações constam no histórico disponível do mês passado? Agrupe por corretora e data para eu conferir com as notas. Indique lacunas e não calcule imposto.',
  },
  jcp: {
    tema: 'proventos', titulo: 'Pagamentos do mês',
    chamada: 'Quanto entrou em dividendos e JCP?', beneficio: 'Confira os pagamentos por empresa e data nos bancos conectados.',
    pergunta: 'O que recebi de proventos este mês?', destaque: 'Entraram R$ 860.', detalhe: 'Foram R$ 600 em dividendos e R$ 260 em JCP, somando os bancos.',
    acao: 'Ver as datas dos créditos', pessoal: 'Quais pagamentos de dividendos e JCP recebi neste mês? Mostre as datas e os valores creditados por empresa, sem presumir retenções.',
  },
  fii: {
    tema: 'proventos', titulo: 'Renda dos fundos',
    chamada: 'Quanto meus FIIs pagam por mês?', beneficio: 'Some os rendimentos dos fundos em todas as corretoras.',
    pergunta: 'Quanto recebi dos meus FIIs nos últimos três meses?', destaque: 'R$ 900, uma média de R$ 300 por mês.', detalhe: 'O fundo A pagou R$ 540 e o fundo B, R$ 360.',
    acao: 'Ver a renda mês a mês', pessoal: 'Quais FIIs da minha carteira mais pagaram rendimentos nos últimos 12 meses? Mostre os valores recebidos por fundo e a média por mês.',
  },
  metodo: {
    tema: 'risco', titulo: 'Peso e risco',
    chamada: 'Uma ação pesa demais na minha carteira?', beneficio: 'Veja como uma queda na sua maior posição afetaria o total.',
    pergunta: 'Se minha maior ação cair 10%, o que muda?', destaque: 'Sua carteira cairia 1,5%.', detalhe: 'A ação representa 15% do total. Considerei os outros ativos estáveis.',
    acao: 'Simular uma queda de 20%', pessoal: 'Qual é a maior posição em ações da minha carteira? Qual seria o impacto de uma queda de 10% nela, mantendo os demais ativos estáveis?',
  },
  bancos: {
    tema: 'indo', titulo: 'Seus investimentos',
    chamada: 'Quanto tenho em todos os bancos?', beneficio: 'Veja o total investido e a divisão entre instituições.',
    pergunta: 'Quanto tenho investido nos meus dois bancos?', destaque: 'R$ 50 mil no total.', detalhe: 'São R$ 30 mil no Banco A e R$ 20 mil no Banco B.',
    acao: 'Comparar os bancos em %', pessoal: 'Quanto tenho investido somando meus bancos conectados? Mostre o total e a participação de cada banco.',
  },
} as const

export type TemaCalculadora = keyof typeof conversasCalculadoras
