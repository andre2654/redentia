/**
 * Estado único do aviso de cookies. A escolha vive no cookie first-party e no
 * localStorage (utils/consent.ts); aqui só a reatividade da interface.
 *
 * useState é a fonte compartilhada: cada useCookie() criaria um ref solto
 * (lição do useAuthState). O cookie é gravado na mão, sem o JSON do useCookie,
 * para o valor ficar `1.granted`.
 *
 * Auditoria #31: o HTML público é guardado na borda e servido a todo mundo,
 * então o SSR não lê a escolha de quem pediu: o aviso sai sempre aberto no
 * HTML. Quem já respondeu não o vê (o script do <head>, utils/consent.ts) e,
 * ao montar, o estado passa a ser o do cookie ou do localStorage.
 */
import {
  CONSENT_STORAGE_KEY,
  apagarCookiesDeRastreio,
  avisarAceite,
  consentimentoNoCookie,
  escreverCookieDeConsentimento,
  interpretarConsentimento,
  serializarConsentimento,
  soltarAvisoJaRespondido,
  type ConsentChoice,
} from '~/utils/consent'

export function useConsent() {
  const escolha = useState<ConsentChoice | null>('nu:consent', () => null)
  const aberto = useState('nu:consent-aberto', () => escolha.value === null)

  function gravar(proxima: ConsentChoice) {
    const valor = serializarConsentimento(proxima)
    escolha.value = proxima
    aberto.value = false
    if (import.meta.client) {
      escreverCookieDeConsentimento(valor)
      try { localStorage.setItem(CONSENT_STORAGE_KEY, valor) }
      catch { /* modo privado: o cookie ainda vale nesta visita */ }
    }
  }

  function aceitar() {
    gravar('granted')
    if (import.meta.client) avisarAceite()
  }

  function recusar() {
    gravar('denied')
    if (import.meta.client) apagarCookiesDeRastreio()
  }

  function reabrir() {
    soltarAvisoJaRespondido()
    aberto.value = true
  }

  onMounted(() => {
    if (escolha.value) return
    const doCookie = consentimentoNoCookie(document.cookie)
    if (doCookie) {
      escolha.value = doCookie
      aberto.value = false
      return
    }
    let guardado: ConsentChoice | null = null
    try { guardado = interpretarConsentimento(localStorage.getItem(CONSENT_STORAGE_KEY)) }
    catch { /* sem armazenamento: sem escolha */ }
    // sem escolha válida o aviso fica visível, mesmo que o script do <head> tenha achado outra coisa
    if (!guardado) { soltarAvisoJaRespondido(); return }
    escolha.value = guardado
    aberto.value = false
    escreverCookieDeConsentimento(serializarConsentimento(guardado))
  })

  return { escolha, aberto, aceitar, recusar, reabrir }
}
