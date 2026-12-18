import { conversasCalculadoras } from './conversasCalculadoras.ts'

// O visitante continua uma carteira fictícia. O assinante pode comparar os
// papéis públicos da lista com a carteira dele sem expor saldo ou posição na URL.
const exemplos = {
  peso: {
    tema: 'risco', titulo: 'Peso na carteira',
    beneficio: 'Some as posições em todas as corretoras e veja a fatia do total.',
    pergunta: 'Tenho algum dos três primeiros ativos?',
    destaque: 'Dois deles somam 18% da carteira.',
    detalhe: 'São R$ 2.400 no primeiro e R$ 1.200 no terceiro, de um total de R$ 20 mil.',
    acao: 'Ver o peso de cada uma',
    pessoal: 'Quais desses papéis tenho nos bancos conectados? Some as posições por ativo e mostre o peso individual e conjunto na carteira.',
  },
  alta: {
    tema: 'indo', titulo: 'Impacto da alta',
    beneficio: 'Veja quanto a valorização de cada ativo acrescentou ao seu saldo.',
    pergunta: 'Uma ação minha subiu 8%. Quanto ganhei?',
    destaque: 'R$ 160 de valorização.',
    detalhe: 'Você tinha R$ 2 mil nessa ação no início do período e não movimentou a posição.',
    acao: 'Ver o impacto no total',
    pessoal: 'Quanto a valorização desses ativos acrescentou à minha carteira no período indicado? Separe os aportes e sinalize se faltar histórico.',
  },
  baixa: {
    tema: 'risco', titulo: 'Impacto da queda',
    beneficio: 'Veja quanto cada queda tirou da carteira em reais.',
    pergunta: 'Uma ação caiu 6%. Quanto isso pesou no meu saldo?',
    destaque: 'A queda tirou R$ 180.',
    detalhe: 'Eram R$ 3 mil nessa ação, de uma carteira de R$ 20 mil. Os demais ativos ficaram estáveis.',
    acao: 'Calcular a queda em %',
    pessoal: 'Quanto a queda desses ativos afetou minha carteira no período indicado? Mostre o impacto em reais e em percentual, se houver histórico.',
  },
  setores: {
    tema: 'risco', titulo: 'Concentração por setor',
    beneficio: 'Junte empresas do mesmo setor, mesmo em bancos diferentes.',
    pergunta: 'Tenho muito dinheiro em um único setor?',
    destaque: 'Bancos concentram 30% da carteira.',
    detalhe: 'Você tem R$ 4 mil em um banco e R$ 2 mil em outro. A carteira soma R$ 20 mil.',
    acao: 'Simular uma queda de 10%',
    pessoal: 'Quanto da minha carteira está em cada setor? Agrupe por empresa e sinalize posições sem classificação.',
  },
  retorno: {
    tema: 'indo', titulo: 'Resultado por ativo',
    beneficio: 'Veja quanto cada ação rendeu em reais nos últimos 12 meses.',
    pergunta: 'Qual ação me rendeu mais nos últimos 12 meses?',
    destaque: 'A ação B acrescentou R$ 300.',
    detalhe: 'Ela subiu 5% sobre R$ 6 mil. A ação A subiu 10%, mas sobre R$ 1 mil.',
    acao: 'Comparar as contribuições',
    pessoal: 'Compare a contribuição dessas ações para o meu resultado nos últimos 12 meses. Separe o ganho em reais do retorno percentual e indique dados ausentes.',
  },
  renda: {
    tema: 'proventos', titulo: 'Renda por ativo',
    beneficio: 'Compare o que caiu na sua conta com o percentual da lista.',
    pergunta: 'O ativo com maior yield foi o que mais me pagou?',
    destaque: 'O segundo pagou mais em reais.',
    detalhe: 'Você recebeu R$ 400 sobre R$ 5 mil nele e R$ 200 sobre R$ 2 mil no primeiro.',
    acao: 'Comparar os percentuais',
    pessoal: 'Quais ativos da minha carteira mais me pagaram em reais nos últimos 12 meses? Mostre os pagamentos por ativo e o total recebido.',
  },
  noticias: {
    tema: 'risco', titulo: 'Notícias e carteira',
    beneficio: 'Descubra quanto do seu dinheiro está nas empresas em destaque.',
    pergunta: 'Quanto tenho nas empresas que saíram nas notícias?',
    destaque: 'R$ 2.500 em duas empresas.',
    detalhe: 'Uma representa 8% da carteira e a outra, 2%. As demais da lista não estão entre suas posições.',
    acao: 'Ver a divisão em reais',
    pessoal: 'Quais destes ativos aparecem na minha carteira? Mostre o valor e o peso por papel, sem atribuir variações às notícias.',
  },
  fundos: conversasCalculadoras.fii,
  juros: conversasCalculadoras.selic,
  prefixado: {
    tema: 'risco', titulo: 'Vencimentos dos prefixados',
    beneficio: 'Junte os prefixados de todos os bancos e veja quanto vence em cada ano.',
    pergunta: 'Meus prefixados vencem todos no mesmo ano?',
    destaque: 'R$ 6 mil dos R$ 8 mil vencem em 2029.',
    detalhe: 'São R$ 4 mil em um banco e R$ 2 mil em outro. O restante vence em 2032.',
    acao: 'Comparar os vencimentos',
    pessoal: 'Agrupe meus prefixados por ano de vencimento. Some o saldo atual de cada ano nos bancos conectados e indique os títulos sem data.',
  },
  ipca: {
    tema: 'risco', titulo: 'Carteira e inflação',
    beneficio: 'Some os títulos ligados ao IPCA em todos os bancos e veja o peso na carteira.',
    pergunta: 'Quanto do meu dinheiro acompanha o IPCA?',
    destaque: 'R$ 5 mil, ou 25% da carteira.',
    detalhe: 'São R$ 3 mil no Tesouro IPCA+ e R$ 2 mil em um CDB ligado ao IPCA.',
    acao: 'Ver a divisão por título',
    pessoal: 'Quanto da minha carteira está em títulos ligados ao IPCA? Separe por título e mostre o total em reais e em percentual. Sinalize indexadores desconhecidos.',
  },
  calendario: {
    tema: 'proventos', titulo: 'Calendário de renda',
    beneficio: 'Junte os pagamentos de todos os bancos e encontre os meses sem renda.',
    pergunta: 'Recebi dividendos todo mês no ano passado?',
    destaque: 'Em 10 dos 12 meses.',
    detalhe: 'Faltaram fevereiro e julho. Ao todo, você recebeu R$ 3.600.',
    acao: 'Comparar as médias',
    pessoal: 'Em quais meses do último ano completo recebi dividendos ou JCP? Some por mês em todos os bancos e diferencie meses sem pagamento dos que não têm histórico.',
  },
  volume: {
    tema: 'risco', titulo: 'Peso dos fundos',
    beneficio: 'Compare o valor dos fundos mais negociados com o total que você tem em FIIs.',
    pergunta: 'Quanto tenho nos FIIs que mais movimentaram dinheiro?',
    destaque: 'R$ 3 mil em dois fundos.',
    detalhe: 'Você tem R$ 2 mil em um e R$ 1 mil no outro. Ao todo, são R$ 12 mil em FIIs.',
    acao: 'Ver a fatia dos dois',
    pessoal: 'Quais desses fundos tenho na carteira? Quanto representam juntos do total investido em FIIs?',
  },
  preco: {
    tema: 'risco', titulo: 'Peso após o aporte',
    beneficio: 'Simule a compra e veja quanto da carteira ficaria em uma só ação.',
    pergunta: 'E se eu aplicar mais R$ 1 mil nessa ação?',
    destaque: 'O peso subiria de 10% para 14,3%.',
    detalhe: 'Hoje são R$ 2 mil de R$ 20 mil. Com dinheiro novo, seriam R$ 3 mil de R$ 21 mil.',
    acao: 'Simular uma queda de 10%',
    pessoal: 'Simule um aporte novo de R$ 1 mil no primeiro papel da lista. Quanto ele pesaria na minha carteira antes e depois? Sem recomendação de compra.',
  },
} as const

type Exemplo = keyof typeof exemplos
const temas: Record<string, [Exemplo, string]> = {
  'acoes-que-pagam-dividendos': ['renda', 'Qual ação mais me pagou em dividendos?'],
  'acoes-que-pagam-dividendos-mensais': ['calendario', 'Recebi dividendos todos os meses?'],
  rankings: ['peso', 'Quais desses ativos eu já tenho?'],
  'redentia-score': ['peso', 'Quanto tenho nas líderes do Score?'],
  'buy-and-hold': ['retorno', 'Qual ação mais aumentou meu patrimônio?'],
  'maiores-roe': ['retorno', 'As líderes em ROE também renderam para mim?'],
  'maiores-margem-liquida': ['setores', 'Minha carteira depende de um único setor?'],
  'nunca-tiveram-prejuizo': ['retorno', 'Quais dessas empresas me deram retorno?'],
  'maiores-dividend-yield': ['renda', 'Quem mais me pagou em reais?'],
  'mais-baratas-graham': ['preco', 'E se eu comprar mais dessa ação?'],
  'mais-baratas-bazin': ['renda', 'Quais ações mais contribuíram para minha renda?'],
  'menores-pl': ['setores', 'Quanto concentrei em empresas do mesmo setor?'],
  'maior-potencial-upside': ['preco', 'Quanto pesaria essa ação depois de um aporte?'],
  'maiores-valor-mercado': ['peso', 'Quanto tenho nas maiores da bolsa?'],
  'maiores-receitas': ['setores', 'Qual setor pesa mais na minha carteira?'],
  'maiores-lucros': ['retorno', 'O lucro dessas empresas virou ganho para mim?'],
  'maiores-caixa': ['peso', 'Quanto tenho nas empresas com mais caixa?'],
  'crescimento-receita-5-anos': ['retorno', 'A receita cresceu. E o meu investimento?'],
  'crescimento-lucro-5-anos': ['retorno', 'O lucro cresceu. E o meu investimento?'],
  'maiores-altas-mes': ['alta', 'Quanto as altas dos últimos 30 dias me renderam?'],
  'maiores-baixas-mes': ['baixa', 'Quanto perdi com as quedas em 30 dias?'],
  'maiores-altas-12-meses': ['alta', 'Quanto as altas me renderam em 12 meses?'],
  'maiores-baixas-12-meses': ['baixa', 'Quanto essas quedas pesaram em 12 meses?'],
  'mais-aparece-noticias': ['noticias', 'Quais manchetes envolvem meu dinheiro?'],
  prefixado: ['prefixado', 'Quando vencem meus prefixados?'],
  ipca: ['ipca', 'Quanto da carteira acompanha o IPCA?'],
  'tesouro-direto': ['juros', 'Quanto do meu dinheiro acompanha a Selic ou o CDI?'],
  'acoes-baratas': ['preco', 'Quanto pesaria essa ação depois da compra?'],
  fiis: ['fundos', 'Quanto meus FIIs me pagam por mês?'],
  'small-caps': ['peso', 'Quais dessas small caps tenho na carteira?'],
  volume: ['volume', 'Tenho os FIIs mais negociados?'],
  bdrs: ['peso', 'Quanto tenho nos BDRs em destaque?'],
}

// Quando o bot ainda não confirmou a prévia, ofereça uma pergunta de contato.
// Texto editorial, sem busca, nomes de ativos ou dados da pessoa.
const contato: Record<Exemplo, string> = {
  peso: 'ver quanto cada ativo representa na minha carteira',
  alta: 'separar a valorização dos meus aportes',
  baixa: 'ver o impacto das quedas no meu saldo',
  setores: 'ver quanto tenho em cada setor',
  retorno: 'comparar o ganho em reais de cada ação',
  renda: 'descobrir qual ativo mais me pagou em dividendos',
  noticias: 'acompanhar as notícias das empresas da minha carteira',
  fundos: 'ver a renda mensal dos meus FIIs',
  juros: 'ver quanto da carteira acompanha a Selic e o CDI',
  prefixado: 'consultar os vencimentos dos meus prefixados',
  ipca: 'ver quanto da minha carteira acompanha o IPCA',
  calendario: 'ver em quais meses recebi dividendos',
  volume: 'conferir o peso dos FIIs mais negociados na minha carteira',
  preco: 'simular como um aporte mudaria o peso de uma ação',
}

// Use apenas os símbolos públicos que a pessoa vê, nunca dados da sessão.
export function conversaRanking(slug: string, papeis: string[] = [], filtro = '') {
  const categoria = slug === 'fiis' && filtro === 'volume' ? 'volume'
    : filtro === 'renda-fixa' ? 'prefixado'
    : slug === 'tesouro-direto' && filtro !== 'selic' ? (filtro === 'ipca' ? 'ipca' : 'prefixado')
    : filtro === 'fiis' && ['rankings', 'maiores-dividend-yield'].includes(slug) ? 'fiis'
    : filtro === 'bdrs' && slug === 'rankings' ? 'bdrs' : slug
  const [id, chamada] = temas[categoria] ?? temas.rankings!
  const tickers = [...new Set(papeis.filter(t => /^[A-Z][A-Z0-9]{3}\d{1,2}$/.test(t)))].slice(0, 3)
  const periodo = slug.endsWith('-mes') ? 'Últimos 30 dias. ' : slug.endsWith('-12-meses') ? 'Últimos 12 meses. ' : ''
  const semLista = !tickers.length && ['peso', 'alta', 'baixa', 'retorno', 'noticias', 'preco', 'volume'].includes(id)
  const tema = semLista ? 'setores' : id
  const cena = exemplos[tema]
  const canal = tema === 'fundos' ? 'calc-fii' : tema === 'juros' ? 'calc-selic' : `rank-${tema}` as const
  const foco = tickers.length && !['fundos', 'juros', 'prefixado', 'ipca', 'setores', 'calendario'].includes(tema)
    ? ' Papéis da lista: ' + tickers.join(', ') + '.' : ''
  return {
    ...cena, canal,
    contato: `Oi, Aportou! Como faço para ${contato[tema]} pelo WhatsApp?`,
    chamada: semLista ? 'Qual setor pesa mais na minha carteira?' : chamada,
    pessoal: semLista ? cena.pessoal : periodo + cena.pessoal + foco,
  } as const
}
