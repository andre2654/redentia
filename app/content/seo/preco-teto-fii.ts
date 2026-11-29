/**
 * /calculadora/preco-teto/fii
 * Preço-teto de FII pela divisão de Bazin. O yield é parâmetro de quem calcula.
 * O 6% é o exemplo do piso de Décio Bazin em Faça Fortuna com Ações (1992).
 * Não indica fundo e não promete rendimento.
 */
import type { NuFaqItem } from '~/types/market'

export const PRECO_TETO_FII_PATH = '/calculadora/preco-teto/fii'
export const PRECO_TETO_FII_TITLE = 'Preço-teto de FII: calculadora de Bazin'
export const PRECO_TETO_FII_H1 = 'Preço-teto de FII: a conta dos rendimentos.'
export const PRECO_TETO_FII_DESCRIPTION = 'Calcule o preço-teto de um FII: rendimentos de 12 meses por cota divididos pelo yield que você escolhe. O 6% é exemplo. Não é recomendação.'
export const PRECO_TETO_FII_ATUALIZADO = '2026-11-29'

export const FONTE_B3 = 'https://www.b3.com.br'
export const FONTE_BAZIN = 'Décio Bazin, Faça Fortuna com Ações (1992)'

export const PRECO_TETO_FII_FAQ: NuFaqItem[] = [
  {
    q: 'Como calcular o preço-teto de um FII?',
    a: 'Some os rendimentos por cota com data com nos últimos 12 meses e divida pelo yield mínimo desejado, em decimal. Com R$ 1,20 e 6% (0,06), a conta fecha em R$ 20,00. Esses dois números são um exemplo hipotético, não são rendimentos nem cotação de nenhum fundo. O resultado é um parâmetro de estudo e não é recomendação.',
  },
  {
    q: 'Por que o yield começa em 6%?',
    a: 'O 6% é o piso de dividend yield que Décio Bazin adotou em Faça Fortuna com Ações, de 1992. Nesta página ele só preenche o campo como exemplo. O yield da conta é o número que você deixar escrito. Trocar o percentual muda a régua. Não é recomendação.',
  },
  {
    q: 'De onde vêm os rendimentos quando informo o ticker?',
    a: 'Da mesma base de /fiis e de /dividendos/{ticker}: avisos de proventos da B3 para a soma de 12 meses, e a cotação com a data do pregão quando a base a traz. A página mostra a data e a fonte. Se a base não responder, os campos continuam manuais e nenhum número é inventado.',
    link: { texto: '/fiis', to: '/fiis' },
  },
  {
    q: 'Amortização entra no preço-teto?',
    a: 'Não. A soma usa só rendimento de renda com data com na janela de 365 dias, a mesma leitura de /dividendos. Amortização devolve capital e fica de fora. A página informa o valor de amortização quando a base o traz, em linha separada, com a fonte.',
  },
  {
    q: 'O preço-teto é uma recomendação?',
    a: 'Não é recomendação. O preço-teto é um parâmetro de estudo. Ele depende dos rendimentos informados e do yield que você escolheu. Não escolhe fundo, não promete rendimento e não diz o que fazer com a cota.',
  },
  {
    q: 'A fórmula de Graham entra nesta conta?',
    a: 'Não. Graham usa lucro por ação e valor patrimonial, na raiz de 22,5 × LPA × VPA. Essa página só divide rendimentos por yield. A fórmula de Graham está na página do método. Não é recomendação.',
    link: { texto: 'fórmula de Graham', to: '/calculadora/preco-teto/graham' },
  },
]
