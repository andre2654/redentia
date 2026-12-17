// Peças comuns às oito páginas: o menu, o fecho com o logo grande e a linha do aviso regulatório.
import { esc, MARCA, EMPRESA } from './fonte.mjs'

export const LOGO_MIOLO = `<g fill="none" stroke="currentColor" stroke-width="25"><circle cx="50" cy="50" r="37.5"/><circle cx="173" cy="50" r="37.5"/><circle cx="280.5" cy="50" r="37.5"/><circle cx="520.5" cy="50" r="37.5"/><path d="M593.5 2 V54 A35.25 35.25 0 0 0 664 54"/></g><g fill="currentColor"><rect x="83" y="2" width="25" height="98"/><path d="M121 2 H146 V124 A12 12 0 0 1 134 136 H121 Z"/><path d="M340 100 V26 A26 26 0 0 1 366 0 H399 V23 H372 Q365 23 365 31 V100 Z"/><path d="M408 -25 Q408 -38 421 -38 H433 V62 Q433 77 448 77 H463 V101 H440 Q408 101 408 69 Z"/><rect x="651.5" y="2" width="25" height="98"/></g>`
export const BANDEIRA = 'M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z'
export const ZAP = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.3-.2-2.9.8.8-2.8-.2-.3A8.2 8.2 0 0 1 12 3.8Z"/></svg>'

export function menu(atual) {
  const links = [['Como funciona', '/institucional/how-works'], ['Sobre', '/institucional/about'], ['Aportou MCP', '/mcp']]
  return `<header class="ad-menu">
  <a class="ad-marca" href="/" aria-label="Aportou, início"><svg viewBox="-2 -40 681 178" aria-hidden="true">${LOGO_MIOLO}<path fill="#2563eb" d="${BANDEIRA}"/></svg></a>
  <nav aria-label="Principal">${links.map(([r, h]) => `<a href="${h}"${h === atual ? ' aria-current="page"' : ''}>${r}</a>`).join('')}</nav>
  <div class="ad-menu-acoes"><a class="ad-bt ad-bt--nada" href="/login">Entrar</a><a class="ad-bt ad-bt--tinta" href="/assinar?quiz=1&amp;de=institucional">Criar conta</a></div>
</header>`
}

// o fecho: o céu ao entardecer, um pedido só, o logo grande; o título é <p> (a página não ganha H2)
// salvo quando a página de origem já tem esse título como H2 (o MercadoFecho da /mcp)
export function fecho({ titulo, tag = 'p', texto = '', botao, link, rotulo = '', curto = false }) {
  return `<section class="ad-fecho${curto ? ' ad-fecho--curto' : ''}" id="fecho">
  <div class="ad-quadro ad-quadro--tarde">
    <canvas class="ad-ceu" data-hora="1" aria-hidden="true"></canvas><span class="ad-grao"></span>
    <div class="ad-fecho-txt">${rotulo ? `<p class="ad-mono ad-fecho-rot">${esc(rotulo)}</p>` : ''}<${tag} class="ad-serifa ad-fecho-t">${titulo}</${tag}>${texto ? `<p class="ad-fecho-p">${texto}</p>` : '<div class="ad-fecho-p"></div>'}${botao ? `<a class="ad-bt ad-bt--claro" href="${botao.href}">${esc(botao.rotulo)}</a>` : ''}${link ? `<a class="ad-fecho-link" href="${link.href}">${esc(link.rotulo)}</a>` : ''}</div>
    <svg class="ad-fecho-logo" viewBox="-2 -40 681 178" aria-hidden="true">${LOGO_MIOLO}<path class="ad-fecho-band" d="${BANDEIRA}"/></svg>
  </div>
  ${pe()}
</section>`
}

// a linha do aviso regulatório: o texto e os links da linha legal do rodapé do site (NuFooterAportou)
export function pe() {
  return `<div class="ad-pe">
    <p class="ad-pe-aviso">${esc(MARCA.assinatura)}. A Aportou não é corretora nem consultoria de valores mobiliários. O conteúdo é educativo e não é recomendação de compra ou venda. Simulações não garantem resultado.</p>
    <nav class="ad-pe-links" aria-label="Legal"><a href="/institucional/privacy">Privacidade</a><a href="/institucional/cookies">Cookies</a><a href="/institucional/terms">Termos</a><button type="button" data-reabrir-cookies>Preferências de cookies</button></nav>
    <p class="ad-pe-copy">© 2026 ${esc(MARCA.nome)} · ${esc(MARCA.assinatura)} · ${esc(EMPRESA.razaoSocial)} · CNPJ ${esc(EMPRESA.cnpj)}</p>
  </div>
  <div class="ad-consent" id="ad-consent" role="dialog" aria-labelledby="ad-consent-t" hidden>
    <p class="ad-consent-t" id="ad-consent-t">Análise e anúncios só com a sua escolha.</p>
    <p class="ad-consent-estado"><span data-consent-estado></span> <a class="ad-link" href="/institucional/privacy">Privacidade</a> · <a class="ad-link" href="/institucional/cookies">Cookies</a></p>
    <div class="ad-consent-bts"><button type="button" class="ad-bt ad-bt--linha" data-consent="recusado">Recusar</button><button type="button" class="ad-bt ad-bt--tinta" data-consent="aceito">Aceitar</button></div>
  </div>`
}

export const rodapeScripts = (proprio = '') => `<script src="../_base/ad.js"></script>
${proprio ? `<script>\n${proprio}\n</script>` : ''}
</body>
</html>
`
