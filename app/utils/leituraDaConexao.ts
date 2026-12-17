/**
 * Em que pé está a leitura do banco de quem ainda não tem carteira (05/12/2026).
 *
 * A /carteira vazia (CarteiraVazia) decidia só pelo status do item: UPDATED
 * era "pronto". Só que o backend grava UPDATED no passo 1 do sync, ANTES de
 * importar contas e posições; o last_synced_at é que sai depois das posições
 * (SyncPluggyConnectionJob, redentia-api). Com o item já UPDATED na volta do
 * widget, a tela recarregava a carteira cedo demais, achava vazio e ficava no
 * esqueleto "aparecem aqui sozinhos" para sempre, sem conferir de novo. E,
 * recarregada a página, voltava ao "Conecte seu banco" como se nada tivesse
 * acontecido.
 *
 * Aqui a regra fica num lugar só, sem Nuxt, para os testes:
 *  - 'nenhuma'  sem conexão: o convite de sempre;
 *  - 'lendo'    a última conexão ainda está sendo lida (CREATING, UPDATING, ou
 *               UPDATED sem last_synced_at);
 *  - 'erro'     o banco recusou ou pediu confirmação;
 *  - 'pronta'   leitura terminada; `comInvestimentos` diz se veio alguma posição.
 */

export interface ConexaoLida {
  id: number
  status: string
  institution_name?: string | null
  last_synced_at: string | null
  positions_count?: number | null
}

export type EstadoDaLeitura =
  | { fase: 'nenhuma'; banco: null }
  | { fase: 'lendo' | 'erro' | 'incompleta'; banco: string | null }
  | { fase: 'pronta'; banco: string | null; comInvestimentos: boolean }

const PRONTO = ['UPDATED', 'OUTDATED']
const ERRO = ['LOGIN_ERROR', 'WAITING_USER_INPUT', 'ERROR', 'ITEM_NOT_FOUND']

/** a conexão mais nova (o id cresce a cada conexão criada) */
export function ultimaConexao<T extends ConexaoLida>(conexoes: readonly T[] | null | undefined): T | null {
  if (!conexoes?.length) return null
  return [...conexoes].sort((a, b) => b.id - a.id)[0] ?? null
}

export function estadoDaLeitura(conexoes: readonly ConexaoLida[] | null | undefined): EstadoDaLeitura {
  const ultima = ultimaConexao(conexoes)
  if (!ultima) return { fase: 'nenhuma', banco: null }
  const banco = ultima.institution_name?.trim() || null
  if (ERRO.includes(ultima.status)) return { fase: 'erro', banco }
  if (PRONTO.includes(ultima.status) && ultima.last_synced_at) {
    const n = ultima.positions_count
    if (n == null || !Number.isInteger(n) || n < 0 || (ultima.status === 'OUTDATED' && n === 0)
      || !Number.isFinite(Date.parse(ultima.last_synced_at))) return { fase: 'incompleta', banco }
    return { fase: 'pronta', banco, comInvestimentos: n > 0 }
  }
  return { fase: 'lendo', banco }
}
