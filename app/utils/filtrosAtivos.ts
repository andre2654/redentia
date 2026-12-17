import type { FatiaMundo } from './exposicaoNoMundo'

export const criterios = [
  { id: 'alta', nome: 'Subiram hoje', grupo: 'Hoje' },
  { id: 'baixa', nome: 'Caíram hoje', grupo: 'Hoje' },
  { id: 'ganho', nome: 'Acima do custo', grupo: 'Desde a compra' },
  { id: 'perda', nome: 'Abaixo do custo', grupo: 'Desde a compra' },
  { id: 'renda', nome: 'Com proventos', grupo: 'Últimos 12 meses' },
  { id: 'negocios', nome: 'Com negociações', grupo: 'Últimos 12 meses' },
] as const
type Criterio = typeof criterios[number]
export interface FiltrosAtivos {
  classe: string
  local: FatiaMundo | null
  risco: string
  condicoes: Criterio['id'][]
}
export function filtrosVazios(): FiltrosAtivos {
  return { classe: '', local: null, risco: '', condicoes: [] }
}

export function alternarCondicao(filtros: FiltrosAtivos, c: Criterio) {
  const lista = filtros.condicoes
  if (lista.includes(c.id)) {
    filtros.condicoes = lista.filter(id => id !== c.id)
    return
  }
  // Alta e queda se excluem, mas é possível ter recebido e negociado o mesmo papel.
  const opostos = c.grupo === 'Últimos 12 meses' ? [] : criterios.filter(item => item.grupo === c.grupo)
  filtros.condicoes = [...lista.filter(id => !opostos.some(o => o.id === id)), c.id]
}
