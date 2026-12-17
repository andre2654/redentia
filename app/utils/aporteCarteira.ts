import { B3_TICKER_RE } from './tickerClass.ts'

// Exemplo público, sem consultar a conta. A mensagem de continuação é
// reconhecida por PreviaWhatsApp. O assinante pergunta ao chat da carteira.
export function aporteCarteira(ativo: string) {
  const ticker = ativo.trim().toUpperCase()
  if (!B3_TICKER_RE.test(ticker)) return null
  return {
    ticker,
    chamada: 'E se eu investir R$\u00a01.000 em\u00a0' + ticker + '?',
    pergunta: 'Com mais R$\u00a01.000 em ' + ticker + ', quanto da minha carteira fica nessa ação?',
    destaque: 'O peso de ' + ticker + ' sobe de 5% para 9,5%.',
    detalhe: 'Somando seus dois bancos, a posição passaria de R$\u00a01 mil para R$\u00a02 mil numa carteira de R$\u00a021 mil.',
    exemplo: 'No exemplo do aporte de R$ 1.000 em ' + ticker + ', quanto eu perderia se o ativo caísse 10%?',
    pessoal: 'Considerando meus bancos conectados, quanto ' + ticker + ' representa na minha carteira hoje? E se eu investir mais R$ 1.000 de dinheiro novo nesse ativo, qual seria o peso depois?',
  }
}
