/**
 * Login (auditoria 17/12/2026, #106): quando a resposta da verificação (código
 * por e-mail ou WhatsApp, Google, Apple) já traz o usuário com os três campos
 * que a sessão guarda (id, nome e e-mail, mesmo nulos), o /auth/me não traz
 * nada a mais para o estado (`NuUser` = id, nome, e-mail, montados da mesma
 * forma) e o login navega sem esperá-lo. Faltando qualquer um, null: espera o
 * /auth/me, como antes. Nenhuma tela com usuário incompleto.
 */
export interface UsuarioDaVerificacao { id?: number | null; name?: string | null; email?: string | null }

export function usuarioDaVerificacao(u: UsuarioDaVerificacao | null | undefined): { id: number; name: string; email?: string } | null {
  if (!u || typeof u.id !== 'number' || !Number.isFinite(u.id) || u.id <= 0) return null
  if (!('name' in u) || !('email' in u)) return null
  if (u.name != null && typeof u.name !== 'string') return null
  if (u.email != null && typeof u.email !== 'string') return null
  return { id: u.id, name: u.name ?? '', email: u.email ?? undefined }
}
