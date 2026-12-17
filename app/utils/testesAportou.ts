export type TesteAportou = 'titulo' | 'botao' | 'carteira'

export function varianteDaVisita(teste: TesteAportou, visita: string) {
  const opcoes = teste === 'botao' ? ['controle', 'perguntas', 'como'] : ['controle', teste === 'titulo' ? 'pergunta' : 'sugestao']
  return opcoes[Number.parseInt(visita.slice(0, 8), 16) % opcoes.length] ?? 'controle'
}
