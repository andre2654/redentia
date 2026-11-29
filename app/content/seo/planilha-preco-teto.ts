/**
 * /planilha/preco-teto
 * Planilha estática de preço-teto (ações e FIIs). Sem cadastro e sem ticker.
 * Bazin, Graham e projetivo, com as fórmulas já usadas nas calculadoras.
 */
import type { NuFaqItem } from '~/types/market'

export const PLANILHA_PRECO_TETO_PATH = '/planilha/preco-teto'
export const PLANILHA_PRECO_TETO_TITLE = 'Planilha de preço-teto: Bazin e Graham'
export const PLANILHA_PRECO_TETO_H1 = 'Planilha de preço-teto: Bazin, Graham e projetivo.'
export const PLANILHA_PRECO_TETO_DESCRIPTION = 'Baixe a planilha de preço-teto para ações e FIIs, com as fórmulas de Bazin, Graham e do método projetivo. Exemplos hipotéticos. Não é recomendação.'
export const PLANILHA_PRECO_TETO_ATUALIZADO = '2026-11-29'
export const PLANILHA_XLSX_PATH = '/planilhas/preco-teto.xlsx'
export const PLANILHA_CSV_PATH = '/planilhas/preco-teto.csv'

export const FONTE_BAZIN = 'Décio Bazin, Faça Fortuna com Ações (1992)'
export const FONTE_GRAHAM = 'Benjamin Graham, O Investidor Inteligente: o 22,5 é 15 × 1,5'

export const PLANILHA_PRECO_TETO_FAQ: NuFaqItem[] = [
  {
    q: 'A planilha recomenda algum ativo?',
    a: 'Não. Não há ticker na planilha. As células de entrada começam vazias. A coluna ao lado é um exemplo hipotético, com números redondos, rotulado como exemplo. O preço-teto que a fórmula devolver depende das premissas que você escrever. Não é recomendação.',
  },
  {
    q: 'Como o método Bazin entra na planilha?',
    a: 'Preço-teto = rendimentos dos últimos 12 meses por ação ou cota ÷ yield desejado. O exemplo usa R$ 1,20 e 6% (0,06), que fecham em R$ 20,00. O 6% é o piso de Décio Bazin em Faça Fortuna com Ações, de 1992, colocado como exemplo. O verbete de Bazin resume a conta. O yield da sua coluna é o que você informar. Não é recomendação.',
    link: { texto: 'verbete de Bazin', to: '/glossario/preco-teto-bazin' },
  },
  {
    q: 'Qual é a fórmula de Graham na planilha?',
    a: 'Preço-teto = raiz de 22,5 × LPA × VPA. O 22,5 é 15 × 1,5, os limites de P/L e de P/VP que Benjamin Graham propôs para o investidor defensivo. O exemplo hipotético usa LPA de R$ 3,50 e VPA de R$ 18,00, os mesmos números redondos da página da fórmula. Não é cotação de nenhum papel.',
    link: { texto: 'página da fórmula', to: '/calculadora/preco-teto/graham' },
  },
  {
    q: 'O que é o método projetivo nesta planilha?',
    a: 'Preço-teto = DPA projetado ÷ yield desejado. O DPA projetado é a premissa de dividendo do próximo ciclo, não um fato. Na calculadora do site essa premissa entra como o dividendo dos últimos 12 meses vezes (1 + crescimento). Com crescimento zero, a conta repete o Bazin. Não é recomendação.',
    link: { texto: 'calculadora do site', to: '/calculadora/preco-teto/projetivo' },
  },
  {
    q: 'Preciso cadastrar para baixar?',
    a: 'Não. O CSV e o .xlsx são arquivos estáticos desta página. O download não pede conta e não envia os números que você digitar na planilha. A Aportou não recebe essa planilha de volta.',
  },
  {
    q: 'Os exemplos são de algum fundo ou ação?',
    a: 'Não. R$ 1,20, 6%, LPA de R$ 3,50 e VPA de R$ 18,00 são números redondos de exemplo, os mesmos já usados nas páginas de Bazin e de Graham. Não são rendimentos, lucro nem cotação de nenhum ativo. Para um FII com a base do site, a conta interativa fica na calculadora de preço-teto de FII.',
    link: { texto: 'calculadora de preço-teto de FII', to: '/calculadora/preco-teto/fii' },
  },
]
