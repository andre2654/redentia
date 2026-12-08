/**
 * Qual rodapé a página leva (segunda passada, 08/12/2026). A página declara
 * `definePageMeta({ rodape: 'enxuto' | false })`; sem declarar, vale a rota:
 *   - a conversa em tela cheia: nenhum (o campo da conversa é o pé da tela);
 *   - a /assinar: nenhum (ela tem o pé próprio, com Termos e Privacidade:
 *     dois rodapés na mesma tela, não);
 *   - as telas de uso, logadas e fora do índice (carteira, conta, avisos,
 *     simulação): o enxuto, só a linha legal;
 *   - o resto: o completo (os links que o Google segue).
 * Lido da rota (route.meta e path), que existe antes do layout desenhar: o
 * HTML do servidor e a hidratação saem iguais.
 */
export type RodapeDaPagina = 'completo' | 'enxuto' | false

const SEM_RODAPE = ['/conversa', '/dev/conversa', '/assinar']
const ENXUTO = ['/carteira', '/conta', '/avisos', '/simulacao', '/dev/carteira-k1', '/dev/carteira-nova']

const naRota = (path: string, lista: string[]) => lista.some((r) => path === r || path.startsWith(`${r}/`))

export function rodapeDaPagina(path: string, meta?: unknown): RodapeDaPagina {
  if (meta === false || meta === 'enxuto' || meta === 'completo') return meta
  const p = (path.split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/'
  if (naRota(p, SEM_RODAPE)) return false
  if (naRota(p, ENXUTO)) return 'enxuto'
  return 'completo'
}
