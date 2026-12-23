import type { RankingCopy } from '~/types/rankings'

const copy: RankingCopy = {
  answerFirst: '',
  educationalSections: [
    {
      h2: 'Como a alta é calculada?',
      paragraphs: [
        'Se um ativo passou de R$ 20 para R$ 25 em 12 meses, a alta foi de 25%. A conta usa o preço inicial como base.',
        'Quem comprou a R$ 24 teve uma alta de 4,2% até os mesmos R$ 25. A data de entrada muda o resultado.',
      ],
    },
    {
      h2: 'Como interpretar o ranking',
      paragraphs: [
        'Momentum é o nome da estratégia que compra o que subiu, apostando que a alta continua. O risco aparece na virada: quando a tendência muda, as ações que mais subiram podem estar entre as que mais caem.',
        'A leitura oposta, chamada de contrarian, desconfia das primeiras posições: parte da ideia de que o preço já inclui as boas notícias. A lista não diz qual das duas leituras vale para cada ação. Ela mostra só a alta que já aconteceu.',
      ],
    },
    {
      h2: 'Limitações',
      paragraphs: [
        'Rentabilidade passada não garante a futura. Uma alta pode vir de um lucro maior ou de um múltiplo maior, quando o mercado passa a pagar mais por cada real de lucro. Comparar o lucro, o P/L e a margem de um ano para o outro mostra de onde a alta veio.',
        'Ações de empresas pequenas e pouco negociadas (small caps de baixa liquidez) podem subir muito com poucos compradores. O volume médio diário ajuda a ver se a alta teve muita gente negociando.',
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
      q: 'Comprar ações em alta funciona?',
      a: 'Não há resposta única. Quem segue o momentum compra o que subiu porque espera que a alta continue por mais alguns meses. Às vezes ela continua, às vezes vira, e o que mais subiu pode cair mais. A alta de 12 meses, sozinha, não diz o que vem depois.',
    },
    {
      q: 'O que faz uma ação subir muito em 12 meses?',
      a: 'Combinação de fatores: lucro crescendo acima do mercado, expansão de múltiplo (mercado paga mais por cada real de lucro), notícias positivas (aquisição, expansão, prêmio), mudança setorial (ciclo de commodities, política favorável), entrada de fluxo institucional. Os balanços mostram se o lucro acompanhou o preço.',
    },
    {
      q: 'Como saber se uma alta vai continuar?',
      a: 'Não dá para saber. O que dá para ver é de onde a alta veio. Se o lucro cresceu no mesmo ritmo do preço, o P/L ficou parecido. Se só o preço subiu, o P/L ficou maior e a cotação passou a depender mais do que o mercado espera.',
    },
    {
      q: 'Vale a pena vender ações em alta?',
      a: 'A alta sozinha não responde. A decisão depende do motivo da compra, do prazo de cada pessoa, do peso da ação na carteira e do imposto sobre o ganho. Este ranking mostra o que já subiu. Ele não é um sinal de compra nem de venda.',
    },
  ],
}

export default copy
