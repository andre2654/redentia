/**
 * Guia: Open Finance, a página de quem procura um app para juntar a carteira
 * de várias corretoras e acompanhar os proventos.
 *
 * Reescrita em 08/12/2026 (revisão de SEO). Regras do texto:
 *  - fato sobre Open Finance só com a página do Banco Central aberta no dia
 *    (bcb.gov.br/estabilidadefinanceira/openfinance, /entender-open-finance,
 *    /seguranca-open-finance e /cliente-open-finance, lidas em 08/12/2026 pela
 *    API do próprio site: /api/paginasite/sitebcb/estabilidadefinanceira/...).
 *    Ficaram de fora, por não terem sido conferidos na norma: o prazo máximo
 *    do consentimento e o custo de autorizar para o cliente;
 *  - o que a carteira mostra é o que está no código (K1Carteira, carteiraTabela,
 *    CarteiraProventosContas, ContaOpenFinance, a vitrine de bancos da /assinar).
 *    O agregador da conexão não é nomeado;
 *  - a carteira é paga: nada de "grátis" para conectar contas. O preço não
 *    aparece aqui (decisão do dono pendente); o CTA leva à /assinar, que mostra;
 *  - os caminhos são comparados por tipo, sem nomear app de ninguém.
 *
 * HTML dos blocos é local e confiável: só <strong> e <a href> internos.
 */
import type { GuideDoc } from '~/types/guias'

export const OPEN_FINANCE_GUIDE: GuideDoc = {
  slug: 'open-finance',
  tag: 'Guia Aportou',
  title: 'Open Finance: como juntar a carteira de várias corretoras',
  dek: 'Os três jeitos de ver tudo numa tela (planilha, app que importa da B3, app com Open Finance), o que cada um mostra e o que o Banco Central garante sobre os seus dados.',
  description:
    'Como acompanhar a carteira e os proventos de várias corretoras e bancos num lugar só: planilha, app que importa da B3 ou Open Finance. As regras do Banco Central e o que a Aportou mostra.',
  summary:
    'Cada banco mostra só o que está com ele. Veja os três caminhos para juntar a carteira, como funciona a autorização do Open Finance pelas regras do Banco Central e o que a carteira da Aportou mostra.',
  minutes: 8,
  author: 'Equipe Aportou',
  datePublished: '2026-07-08',
  dateModified: '2026-12-08',
  updatedLine: 'Atualizado em 8 dez 2026 · 8 min de leitura',
  updatedShort: 'atualizado em dez 2026',
  sections: [
    {
      id: 'sec-1',
      title: 'A resposta curta',
      blocks: [
        {
          kind: 'p',
          html: 'Cada banco e cada corretora mostram só o que está com eles. Para ver a carteira inteira, há três caminhos: <strong>uma planilha</strong> que você mesmo atualiza, <strong>um app que importa o que está na B3</strong>, ou <strong>um app que lê os seus bancos pelo Open Finance</strong>, com a sua autorização e só para leitura.',
        },
        {
          kind: 'p',
          html: 'A Aportou é do terceiro tipo. Você conecta os bancos e as corretoras pelo Open Finance e vê o patrimônio, os ativos por classe e os proventos numa tela só. A carteira faz parte da assinatura da Aportou.',
        },
      ],
    },
    {
      id: 'sec-2',
      title: 'O que é consolidar a carteira',
      blocks: [
        {
          kind: 'p',
          html: 'Consolidar é somar numa tela o que você tem em lugares diferentes: ações e FIIs numa corretora, CDB no banco, Tesouro em outra instituição. Sem essa soma, você não sabe o patrimônio total, quanto tem em cada classe nem quanto vai receber de proventos no mês.',
        },
        {
          kind: 'p',
          html: 'O erro comum é olhar corretora por corretora e decidir sobre um pedaço. Uma ação que parece pequena num app pode ser a maior posição quando você soma tudo. E o provento que cai em três contas diferentes nunca aparece como renda de verdade.',
        },
      ],
    },
    {
      id: 'sec-3',
      title: 'Os três caminhos, lado a lado',
      blocks: [
        {
          kind: 'p',
          html: 'Os três resolvem o mesmo problema com fontes de dado diferentes. A descrição abaixo é do tipo de caminho, não de um app específico: antes de escolher, confira na página de cada app como ele busca os dados e quanto custa.',
        },
        {
          kind: 'checks',
          items: [
            '<strong>Planilha.</strong> O dado vem de você: cada compra, venda e provento entra digitado. Cabe qualquer investimento, de qualquer banco. O custo é o trabalho todo mês e o risco é o erro de digitação ou a planilha que parou no mês em que você esqueceu de lançar.',
            '<strong>App que importa da B3.</strong> O dado vem do que está registrado na bolsa no seu CPF. Dá menos trabalho que a planilha. O que fica fora da B3 depende de cada app, e eventos como desdobramento e bonificação pedem conferência.',
            '<strong>App com Open Finance.</strong> O dado vem direto dos seus bancos e corretoras, depois que você autoriza no app do seu banco. Junta conta, investimentos e proventos sem digitação. O alcance depende do que cada instituição participante envia.',
          ],
        },
        {
          kind: 'p',
          html: 'Para quem quer acompanhar dividendos, o que mais pesa é o provento a receber. Na planilha, você consulta a <a href="/dividendos/agenda">agenda de dividendos</a> e cruza com as suas posições. Num app que lê a carteira, essa conta sai sozinha.',
        },
      ],
    },
    {
      id: 'sec-4',
      title: 'Como o Open Finance funciona para investimentos',
      blocks: [
        {
          kind: 'p',
          html: 'O Open Finance é o sistema do Banco Central que permite levar os seus dados financeiros de uma instituição para outra. Nas palavras do Banco Central, "é você quem decide qual dado quer compartilhar, com qual instituição e por quanto tempo" (bcb.gov.br, página Open Finance, lida em 8 dez 2026).',
        },
        {
          kind: 'p',
          html: 'Pela página "Quero entender mais" do Banco Central (lida em 8 dez 2026), todo compartilhamento pelo Open Finance precisa:',
        },
        {
          kind: 'checks',
          items: [
            'ser <strong>autorizado por você antes</strong>, no app ou no internet banking da instituição;',
            'ter um <strong>objetivo determinado</strong>;',
            'ter um <strong>prazo certo</strong> e adequado a esse objetivo;',
            'poder ser <strong>cancelado a qualquer momento</strong>;',
            'acontecer por <strong>APIs padronizadas</strong>, num ambiente monitorado pelo Banco Central.',
          ],
        },
        {
          kind: 'p',
          html: 'A autorização tem três etapas, descritas na página "Segurança no Open Finance" do Banco Central (lida em 8 dez 2026):',
        },
        {
          kind: 'steps',
          items: [
            '<strong>Consentimento.</strong> Você aprova o compartilhamento e vê quais dados serão enviados e qual banco vai enviá-los.',
            '<strong>Autenticação.</strong> Você é levado ao app ou ao site do banco que guarda os dados e entra do jeito de sempre: biometria, senha ou token. Quem pediu os dados não vê nada dessa etapa.',
            '<strong>Confirmação.</strong> Ainda no seu banco, você confere o resumo (os dados, quem vai recebê-los e o prazo de validade da autorização) e confirma.',
          ],
        },
        {
          kind: 'p',
          html: 'Investimentos entraram no Open Finance em 2023, segundo a linha do tempo do Banco Central. Além de extrato de conta, fatura de cartão e operações de crédito, dá para compartilhar dados de investimentos e de câmbio (página "Sou cliente", lida em 8 dez 2026).',
        },
        {
          kind: 'stats',
          items: [
            { value: '145 milhões', label: 'autorizações de compartilhamento de dados em agosto de 2026 (Banco Central)' },
            { value: '700+', label: 'instituições participantes, entre bancos, cooperativas e corretoras (Banco Central)' },
            { value: '2023', label: 'ano em que os dados de investimentos entraram no compartilhamento (Banco Central)' },
          ],
        },
      ],
    },
    {
      id: 'sec-5',
      title: 'O que a carteira da Aportou mostra',
      blocks: [
        {
          kind: 'p',
          html: 'Depois que você conecta os bancos, a carteira junta o que veio de cada um:',
        },
        {
          kind: 'checks',
          items: [
            '<strong>O patrimônio somado</strong> e a divisão por classe: ações, fundos imobiliários, ETFs, renda fixa e cripto.',
            '<strong>A lista dos ativos</strong>, agrupada por classe ou por conta, para você ver em que banco está cada posição.',
            '<strong>Os proventos</strong>: o que está a caminho, cruzando os pagamentos anunciados com as suas posições, e o que entrou nos últimos 12 meses.',
            '<strong>Os pontos de atenção</strong>, quando algo na carteira pede um olhar.',
            '<strong>Uma IA que responde com os números da sua carteira.</strong> Ela explica, mas não recomenda compra nem venda.',
          ],
        },
        {
          kind: 'p',
          html: 'O acesso é só de leitura: a Aportou vê posições, saldos e proventos, e não movimenta dinheiro. Quando um banco não envia o preço de compra de um ativo, a carteira não inventa o número: o ganho daquele ativo fica sem conta até o dado chegar.',
        },
        {
          kind: 'p',
          html: 'Na página da assinatura aparecem Nubank, Itaú, Bradesco, Banco do Brasil, Santander e Inter entre os bancos que conectam. A lista completa aparece na hora de conectar, dentro da tela de autorização. Para desconectar um banco, é em Conta, na parte de Open Finance.',
        },
        {
          kind: 'p',
          html: 'Com os proventos à vista, duas contas ficam mais fáceis. Quanto a carteira rende por ano em relação ao preço, que a <a href="/calculadora/dividend-yield">calculadora de dividend yield</a> faz para cada ativo. E quanto do que você recebe tem imposto, que o guia de <a href="/guias/imposto-sobre-dividendos">imposto sobre dividendos</a> explica com a regra de 2026.',
        },
      ],
    },
    {
      id: 'sec-6',
      title: 'Cuidados antes de conectar',
      blocks: [
        {
          kind: 'checks',
          items: [
            '<strong>Autorize só no app ou no site oficial do seu banco.</strong> Pelo Banco Central, todo o processo acontece ali, e o banco precisa avisar quando você é levado de uma instituição para a outra.',
            '<strong>Confira o resumo antes de confirmar.</strong> Ele mostra quais dados vão, para quem e por quanto tempo.',
            '<strong>Nem toda instituição participa.</strong> Pelo Banco Central, os maiores bancos são participantes obrigatórios e as instituições menores podem escolher participar. A lista de participantes está no site do Banco Central.',
            '<strong>Dado e pagamento são autorizações diferentes.</strong> Pelo Banco Central, você autoriza o envio dos seus dados ou um serviço de pagamento. Para ver a carteira, a autorização é só de dados.',
          ],
        },
      ],
    },
  ],
  // A carteira é paga e o /carteira exige login: o destino de quem chega pelo
  // guia é a /assinar, que mostra a oferta (antes, o banner levava à home).
  cta: {
    title: 'Ver a carteira de todos os seus bancos',
    subtitle: 'Pelo Open Finance · só leitura · cancele quando quiser',
    to: '/assinar',
  },
  faqTitle: 'Perguntas frequentes',
  faq: [
    {
      q: 'Qual app junta a carteira de várias corretoras?',
      a: 'Há três tipos: a planilha que você atualiza, o app que importa o que está na B3 e o app que lê os seus bancos pelo Open Finance. Quem tem tudo na bolsa resolve com o segundo; quem tem conta, CDB e investimentos em vários bancos precisa de algo que leia todos. A Aportou é do terceiro tipo, e a carteira faz parte da assinatura.',
    },
    {
      q: 'Open Finance é seguro?',
      a: 'Pelo Banco Central, você escolhe qual dado compartilha, com qual instituição e por quanto tempo, e pode cancelar quando quiser. Os dados vão só para a instituição que você autorizou e não passam pelo Banco Central. A autenticação é feita no app do seu banco, e quem pediu os dados não vê essa etapa.',
    },
    {
      q: 'Se eu conectar, o app consegue mexer no meu dinheiro?',
      a: 'Compartilhar dados e iniciar um pagamento são autorizações diferentes no Open Finance: pelo Banco Central, você autoriza o envio dos seus dados ou um serviço de pagamento. A Aportou pede só dados, para leitura, e não movimenta dinheiro.',
    },
    {
      q: 'O Open Finance mostra meus investimentos ou só a conta?',
      a: 'Mostra investimentos também. Pela linha do tempo do Banco Central, o compartilhamento de dados de investimentos começou em 2023, e hoje entram ainda conta, cartão, crédito e câmbio. O que chega depende do que cada instituição participante envia.',
    },
    {
      q: 'Posso cancelar a autorização?',
      a: 'Sim. Pelo Banco Central, você cancela quando quiser, pelo app ou site de qualquer um dos bancos envolvidos. Na Aportou, você desconecta um banco em Conta, na parte de Open Finance, e os ativos dele saem da carteira.',
    },
    {
      q: 'A carteira da Aportou é paga?',
      a: 'Sim. Conectar os bancos e ver a carteira faz parte da assinatura da Aportou. O preço e o período de teste aparecem na página da assinatura, antes de qualquer cobrança. O mercado do dia, as calculadoras e os guias continuam abertos sem conta.',
    },
  ],
  related: ['Como investir em ações', 'Tesouro Direto para iniciantes', 'Dividendos todo mês'],
}
