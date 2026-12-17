/**
 * Onde a assinatura de O mercado da semana aparece além dos formulários das
 * páginas: a faixa do rodapé (NuFooter). O bloco solto antes do rodapé
 * (NuNewsletterConvite) saiu em 03/11/2026. Sem import do Nuxt, para rodar no
 * `node --test` (tests/newsletter-lugares.test.ts).
 */

/** O `formato` que o formulário manda no evento de inscrição. */
export const FORMATOS_CONVITE = ['bloco_mobile', 'bloco_desktop'] as const
export type FormatoConvite = (typeof FORMATOS_CONVITE)[number]

export function formatoConviteValido(formato?: string | null): FormatoConvite | null {
  return (FORMATOS_CONVITE as readonly string[]).includes(formato ?? '')
    ? formato as FormatoConvite
    : null
}
