import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst: '',
  educationalSections: [
    {
      h2: 'Como a queda é calculada?',
      paragraphs: [
        'Se um ativo passou de R$ 25 para R$ 20 em 12 meses, a queda foi de 20%. A conta usa o preço inicial como base.',
        'Para voltar de R$ 20 a R$ 25, seria necessária uma alta de 25%. O valor de partida mudou.',
      ],
    },
    {
      h2: 'Como interpretar o ranking',
      paragraphs: [
        'Contrarian é o nome da estratégia que compra o que caiu, apostando na recuperação. O resultado depende do motivo da queda: um problema passageiro pode ficar para trás, uma mudança permanente no negócio não. A lista mostra quanto o preço caiu, não o motivo.',
        'O ranking é um ponto de partida para a pesquisa. Se uma ação caiu 60%, as perguntas são: a receita caiu junto? A margem se manteve? A dívida aumentou? A gestão mudou? O setor inteiro caiu ou só a empresa?',
      ],
    },
    {
      h2: 'Atenção',
      paragraphs: [
        'Uma ação que caiu 50% pode cair outros 50%. O mercado chama de "pegar faca caindo" a compra feita só porque o preço baixou. Um preço menor do que o de um ano atrás não prova que a ação está barata: o lucro pode ter diminuído junto.',
        'Algumas das ações que mais caem se recuperam, o chamado turnaround. Outras continuam caindo. Não dá para saber de antemão qual é qual. Quem concentra a carteira em uma só fica mais exposto ao erro.',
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
      q: 'Comprar ações em queda funciona?',
      a: 'Não há resposta única. Depende do motivo da queda, que não aparece no preço. Algumas ações voltam à cotação antiga, outras não voltam. A queda de 12 meses, sozinha, não diz qual é o caso.',
    },
    {
      q: 'O que faz uma ação cair 50 por cento ou mais em 12 meses?',
      a: 'Combinação de motivos: queda de lucro real (problema operacional), mudança de regulação (perda de margem), perda de competitividade (concorrente novo), escândalo de governança (perda de confiança), virada de ciclo (commodities, juros, política). Investigar a causa principal é o passo um.',
    },
    {
      q: 'Como diferenciar um turnaround de uma armadilha de valor?',
      a: 'No turnaround, a empresa em crise melhora e os balanços mostram: margem subindo, dívida sob controle, prejuízo que vira lucro. Na armadilha de valor, os mesmos problemas se repetem trimestre após trimestre. Os balanços dos últimos 4 a 6 trimestres ajudam a separar os dois casos, sem garantia.',
    },
    {
      q: 'Vale a pena comprar bancos quando estão em forte queda?',
      a: 'A queda sozinha não responde. Ações de bancos costumam cair quando a inadimplência aumenta e as provisões para calote crescem, ou em uma crise da economia. A inadimplência, as provisões e o ROE de cada balanço mostram se o problema está aumentando ou diminuindo. A recuperação não tem prazo e pode não acontecer. Este ranking não é um sinal de compra nem de venda.',
    },
  ],
}

export default copy
