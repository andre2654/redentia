/**
 * Conectar ou reconectar um banco por link (08/12/2026, _design-aportou/link-de-conexao/CONTRATO.md).
 *
 * A conversa do WhatsApp manda um botão com `/conectar/<token>`; a página abre sem login, lê o link
 * (`GET /api/backend/conexao-por-link/{token}`), abre o widget do agregador com o `accessToken` que veio
 * nele e registra o item (`POST` no mesmo endereço, `{ item_id }`). Aqui mora só o que não depende do
 * Nuxt (o texto de cada estado, a leitura dos erros, a volta do banco), para os testes lerem com o node.
 */

export type ModoDoLink = 'conectar' | 'reconectar'

/** A resposta do `GET /conexao-por-link/{token}`: só o primeiro nome e a instituição, nada de carteira. */
export interface LinkDeConexao {
  modo: ModoDoLink
  instituicao: string | null
  logo: string | null
  primeiro_nome: string | null
  accessToken: string
  provider: string | null
  item_id: string | null
}

/** A tela: um estado por vez. `abrindo` cobre o widget aberto e o registro do item. */
export type EstadoDoLink = 'carregando' | 'pronto' | 'abrindo' | 'sucesso' | 'vencido' | 'sem-assinatura' | 'indisponivel'

/** Os estados que o `/dev/conectar?estado=` mostra (o `pronto` e o `reconectar` são o mesmo estado nos dois modos). */
export const ESTADOS_DO_LINK_DE_DEV = ['carregando', 'pronto', 'reconectar', 'abrindo', 'sucesso', 'vencido', 'sem-assinatura', 'indisponivel'] as const
export type EstadoDeDev = (typeof ESTADOS_DO_LINK_DE_DEV)[number]

/** O token do endereço: opaco, base64 seguro para URL (ou hex). Qualquer outra coisa nem vai ao backend. */
export function tokenDoLinkValido(t: unknown): t is string {
  return typeof t === 'string' && t.length >= 16 && t.length <= 2048 && /^[A-Za-z0-9_\-.~]+$/.test(t)
}

/** O caminho da API (sem a base `/api/backend`). */
export function caminhoDaConexaoPorLink(token: string): string {
  return `/conexao-por-link/${encodeURIComponent(token)}`
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** As instituições que se diz com "a" (a Caixa, a XP, a Rico); o resto é "o" (o Nubank, o Itaú, o BTG). */
const FEMININAS = ['caixa', 'xp', 'rico', 'clear', 'toro', 'agora', 'avenue', 'orama', 'genial', 'warren', 'nuinvest', 'easynvest', 'necton', 'modalmais']

export function artigoDoBanco(nome: string): 'o' | 'a' {
  const primeira = semAcento(nome).split(/\s+/)[0] ?? ''
  return FEMININAS.includes(primeira) ? 'a' : 'o'
}

/** "o Nubank", "a XP Investimentos"; sem nome, "o seu banco". */
export function comArtigoDoBanco(nome: string | null | undefined): string {
  const n = (nome ?? '').trim()
  return n ? `${artigoDoBanco(n)}\u00a0${n}` : 'o seu banco'
}

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface TextoDoLink {
  titulo: string
  frase: string
  botao: string
}

/** O título, a frase e o rótulo do botão da tela de entrada, nos dois modos. */
export function textoDoLink(l: Pick<LinkDeConexao, 'modo' | 'instituicao' | 'primeiro_nome'>): TextoDoLink {
  const nome = (l.primeiro_nome ?? '').trim()
  const oi = nome ? `Oi, ${nome}. ` : ''
  const so = 'Leva um minuto, e a Aportou só lê: não movimenta nada.'
  if (l.modo === 'reconectar' && l.instituicao) {
    const inst = comArtigoDoBanco(l.instituicao)
    return {
      titulo: `Reconectar ${inst}`,
      frase: `${oi}Autorize de novo ${inst} para a Aportou voltar a ler a sua carteira. ${so}`,
      botao: 'Reconectar agora',
    }
  }
  return {
    titulo: 'Conectar um banco',
    frase: `${oi}Escolha o seu banco e autorize a Aportou a ler a sua carteira. ${so}`,
    botao: 'Escolher o banco',
  }
}

/** O texto do sucesso: o nome vem do registro (no `conectar`) ou do link (no `reconectar`). */
export function textoDoSucesso(modo: ModoDoLink, instituicao: string | null | undefined): { titulo: string; frase: string } {
  const inst = (instituicao ?? '').trim()
  if (!inst) return { titulo: 'Pronto. O banco está conectado.', frase: 'Pode voltar ao WhatsApp. Em alguns minutos a Aportou lê tudo.' }
  const com = maiuscula(comArtigoDoBanco(inst))
  const a = artigoDoBanco(inst)
  return modo === 'reconectar'
    ? { titulo: `Pronto. ${com} voltou.`, frase: 'Pode voltar ao WhatsApp. Em alguns minutos a Aportou lê tudo de novo.' }
    : { titulo: `Pronto. ${com} está ${a === 'a' ? 'conectada' : 'conectado'}.`, frase: 'Pode voltar ao WhatsApp. Em alguns minutos a Aportou lê a sua carteira.' }
}

export const FRASE_VENCIDO = 'Peça outro na conversa. Leva um segundo.'
export const FRASE_SEM_ASSINATURA = 'Sem a assinatura ativa, a Aportou não lê bancos. Se acha que é engano, fale com a gente na conversa.'
export const FRASE_INDISPONIVEL = 'Não conseguimos abrir a conexão segura agora. Confira a internet e tente de novo em instantes.'
export const FRASE_NAO_REGISTROU = 'O banco autorizou, mas não conseguimos guardar a conexão aqui. Tente de novo em instantes.'
export const FRASE_BANCO_RECUSOU = 'O banco não concluiu a autorização. Tente de novo; se continuar, fale com a gente na conversa.'

interface ErroDoFetch {
  status?: number
  statusCode?: number
  data?: { code?: unknown; message?: unknown }
}

/** O estado que um erro do backend vira, com a frase quando ela vem dele. */
export function estadoDoErroDoLink(err: unknown, padrao = FRASE_INDISPONIVEL): { estado: 'vencido' | 'sem-assinatura' | 'indisponivel'; frase: string } {
  const e = (err ?? {}) as ErroDoFetch
  const status = e.statusCode ?? e.status
  const code = typeof e.data?.code === 'string' ? e.data.code : null
  if (code === 'link_vencido' || status === 410 || status === 404) return { estado: 'vencido', frase: FRASE_VENCIDO }
  if (code === 'sem_assinatura' || status === 402 || status === 403) return { estado: 'sem-assinatura', frase: FRASE_SEM_ASSINATURA }
  const m = typeof e.data?.message === 'string' ? e.data.message.trim() : ''
  if (code === 'open_finance_indisponivel' && m) return { estado: 'indisponivel', frase: m }
  return { estado: 'indisponivel', frase: padrao }
}

/**
 * A volta do banco (Open Finance, a Malvo): o agregador manda a pessoa de volta ao `oauthRedirectUri`
 * (este mesmo endereço) com `?itemId=…&status=SUCCESS|ERROR|CLOSED&message=…`. Só o SUCCESS com o item
 * conclui; o CLOSED volta ao começo, sem bronca; o ERROR mostra a frase do agregador (é só de exibição).
 */
export type VoltaDoBanco =
  | { tipo: 'concluir'; itemId: string }
  | { tipo: 'fechou' }
  | { tipo: 'erro'; frase: string }

export function voltaDoBanco(q: Record<string, unknown>): VoltaDoBanco | null {
  const um = (v: unknown) => (Array.isArray(v) ? v[0] : v)
  const status = String(um(q.status) ?? '').toUpperCase()
  if (!status) return null
  const itemId = String(um(q.itemId) ?? um(q.item_id) ?? '').trim()
  if (status === 'SUCCESS' && /^[A-Za-z0-9_-]{6,128}$/.test(itemId)) return { tipo: 'concluir', itemId }
  if (status === 'ERROR') {
    const m = String(um(q.message) ?? '').trim().slice(0, 240)
    return { tipo: 'erro', frase: m ? `${m.replace(/[.\s]+$/, '')}. Tente de novo.` : FRASE_BANCO_RECUSOU }
  }
  if (status === 'CLOSED' || status === 'SUCCESS') return { tipo: 'fechou' }
  return null
}

/** As chaves que a volta do banco deixa no endereço: saem depois de lidas (recarregar não registra de novo). */
export const CHAVES_DA_VOLTA = ['itemId', 'item_id', 'status', 'message', 'malvoFlowId']

/** O WhatsApp da Aportou sem mensagem pronta: voltar à conversa não deve deixar "oi" no campo. */
export function voltarAoWhatsapp(numero: string): string {
  return `https://wa.me/${numero.replace(/\D/g, '')}`
}

/** Os dados de exemplo do `/dev/conectar` (sem backend, sem widget). */
export function exemploDoLink(modo: ModoDoLink): LinkDeConexao {
  return {
    modo,
    instituicao: modo === 'reconectar' ? 'Nubank' : null,
    logo: null,
    primeiro_nome: 'André',
    accessToken: 'exemplo',
    provider: 'malvo',
    item_id: modo === 'reconectar' ? 'item-de-exemplo' : null,
  }
}
