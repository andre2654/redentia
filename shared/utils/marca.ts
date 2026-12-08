/**
 * As duas marcas da casa (11/11/2026). A Redentia de investidor virou APORTOU;
 * REDENTIA passou a ser só o produto de escritório (B2B), e assina a Aportou
 * por baixo ("Uma empresa Redentia"). A pessoa jurídica continua em EMPRESA.
 *
 * Todo texto que diz o nome do produto ao investidor lê daqui: título de
 * página, JSON-LD, og:site_name, rodapé, e-mails. Trocar de nome de novo (ou
 * ligar um domínio próprio) é mexer neste arquivo, não em 300.
 */
export const MARCA = {
  nome: 'Aportou',
  frase: 'Investir fica mais claro.',
  titulo: 'Aportou: entenda antes de investir',
  descricao: 'A Aportou explica ações, FIIs e a sua carteira em português claro, com uma IA do seu lado. Não é corretora. O mercado do dia, as calculadoras, os rankings e os guias são grátis e não pedem conta. A carteira conectada pelo Open Finance, os 2.000 cenários e a IA fazem parte da assinatura: R$ 19,99 por mês. Os 3 primeiros dias são grátis; o cartão é pedido no começo e a primeira cobrança vem no fim do teste.',
  assinatura: 'Uma empresa Redentia',
  ia: 'IA da Aportou',
  /** o endereço do site, sem www (o www manda para lá); o código de incorporar dos gráficos aponta para cá */
  site: 'https://aportou.com.br',
  /** o produto de escritório: desde 12/11/2026 fora deste site, em redentia.com.br */
  b2b: 'Redentia',
} as const
