/**
 * Guia: como conectar a carteira de investimentos ao ChatGPT / Claude (Brasil).
 * Captura a intenção "conectar carteira ao ChatGPT" (VAZIA no SERP BR, 2026:
 * o ChatGPT Finances da OpenAI é só EUA/Plaid). Conteúdo honesto (nenhum
 * número inventado), ancorado na página /mcp e no Open Finance. Ângulo:
 * a alternativa brasileira via Aportou MCP. HTML dos blocos só usa <strong>.
 *
 * A chave vem com a conta; a carteira depende dos bancos conectados, que é da
 * assinatura (CV-21 em tests/copy-compliance.test.ts). O caminho de cada
 * assistente foi conferido em 23/12/2026 em claude.com/docs/connectors e em
 * help.openai.com (artigo 12584461): eles mudam, confira antes de mexer.
 */
import type { GuideDoc } from '~/types/guias'

export const CONECTAR_CARTEIRA_AO_CHATGPT_GUIDE: GuideDoc = {
  slug: 'conectar-carteira-ao-chatgpt',
  tag: 'Guia Aportou',
  title: 'Como conectar sua carteira ao ChatGPT e ao Claude',
  dek: 'Dá para conectar a sua carteira ao Claude ou ao ChatGPT em quatro passos, com uma conta na Aportou e os seus bancos conectados, o que faz parte da assinatura. No ChatGPT, depende também do seu plano.',
  description:
    'Como conectar sua carteira ao ChatGPT e ao Claude no Brasil, pelo Open Finance, somente leitura. Conectar os bancos faz parte da assinatura.',
  summary:
    'A IA não conhece a sua carteira. O ChatGPT Finances da OpenAI existe, mas só nos EUA. No Brasil, o Open Finance e o Aportou MCP levam a carteira para o Claude e o Cursor, somente leitura. Conectar os bancos faz parte da assinatura e, no ChatGPT, depende também do seu plano.',
  minutes: 9,
  author: 'Equipe Aportou',
  datePublished: '2026-07-19',
  dateModified: '2026-12-23',
  updatedLine: 'Atualizado em 23 dez 2026 · 9 min de leitura',
  updatedShort: 'atualizado em dez 2026',
  sections: [
    {
      id: 'sec-1',
      title: 'Por que a IA não sabe da sua carteira',
      blocks: [
        {
          kind: 'p',
          html: 'Você pergunta ao ChatGPT "a minha carteira está bem diversificada?" e ele responde com teoria: fala de setores, de percentuais ideais, de não colocar tudo num ativo só. Útil, mas genérico. Ele não sabe que você tem <strong>PETR4, VALE3 e um FII de logística</strong>, porque ninguém deu esses dados a ele.',
        },
        {
          kind: 'p',
          html: 'Um modelo de linguagem só conhece o que veio no treino e o que você digita na conversa. A sua carteira não está em nenhum dos dois. Para a IA responder sobre os SEUS investimentos, ela precisa de uma ponte até os seus dados, e é isso que este guia resolve.',
        },
      ],
    },
    {
      id: 'sec-2',
      title: 'O ChatGPT Finances existe, mas é só nos Estados Unidos',
      blocks: [
        {
          kind: 'p',
          html: 'A OpenAI lançou o ChatGPT com conexão a contas financeiras, mas ele funciona via <strong>Plaid</strong>, o agregador americano, e cobre bancos e corretoras dos Estados Unidos. Ele não conecta a sua conta na XP, no Nubank ou no Itaú.',
        },
        {
          kind: 'p',
          html: 'Ou seja: a resposta que aparece quando você pesquisa "conectar carteira ao ChatGPT" quase sempre é sobre um recurso que não funciona para o investidor brasileiro. A boa notícia é que o Brasil tem a própria infraestrutura para isso, e ela é aberta e regulada.',
        },
      ],
    },
    {
      id: 'sec-3',
      title: 'O caminho brasileiro: Open Finance mais MCP',
      blocks: [
        {
          kind: 'p',
          html: 'A ponte no Brasil tem duas partes. A primeira é o <strong>Open Finance</strong>, o sistema do Banco Central que deixa você compartilhar as suas posições com o seu consentimento, somente leitura, sem entregar senha. Na Aportou, você conecta por ele os seus bancos e corretoras e vê a carteira num lugar só. Essa conexão faz parte da assinatura.',
        },
        {
          kind: 'p',
          html: 'A segunda parte é o <strong>MCP (Model Context Protocol)</strong>, o padrão aberto que conecta assistentes de IA a fontes de dados externas. O Aportou MCP é o servidor oficial da Aportou nesse padrão: com ele, o Claude, o Cursor e outros assistentes compatíveis respondem com cotações da B3, teses e notícias e, com os seus bancos conectados, com a sua carteira.',
        },
        {
          kind: 'stats',
          items: [
            { value: 'Com a conta', label: 'a chave vem junto' },
            { value: 'Só leitura', label: 'a IA nunca compra ou vende' },
            { value: '1 clique', label: 'para revogar quando quiser' },
          ],
        },
      ],
    },
    {
      id: 'sec-4',
      title: 'Como conectar, passo a passo',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Conecte os seus bancos e corretoras na Aportou pelo Open Finance: você escolhe a instituição e autoriza o compartilhamento. Essa conexão faz parte da assinatura.',
            'Gere a sua chave do Aportou MCP em Configurações, na seção MCP. Ela aparece uma única vez, copie na hora.',
            'Ligue a Aportou ao seu assistente. Na janela da chave, o botão Abrir no Claude leva o endereço já preenchido; para o ChatGPT, há um passo a passo.',
            'Pergunte: "como está a minha carteira hoje?" e a resposta vem com os seus números reais.',
          ],
        },
        {
          kind: 'p',
          html: 'O endereço do servidor e o passo a passo também ficam na <a href="/mcp">página do Aportou MCP</a>. Sem os bancos conectados, a chave já responde cotações, teses e notícias; a carteira entra depois.',
        },
      ],
    },
    {
      id: 'sec-5',
      title: 'Quais assistentes funcionam hoje',
      blocks: [
        {
          kind: 'checks',
          items: [
            'O Claude conecta no navegador e vale também no app: confira o endereço, clique em Conectar e cole a chave na página da Aportou.',
            'No Claude, o conector próprio funciona em qualquer plano. No Free cabe um só; no Team e no Enterprise, quem administra a conta adiciona primeiro.',
            'Claude Code e Raycast conectam direto, com o endereço do servidor e a chave. No Cursor, depende da versão do aplicativo.',
            'Já o caminho da OpenAI depende do seu plano no ChatGPT. Quando a opção aparece, você cria um plugin com o endereço do servidor, escolhe OAuth, instala e cola a chave na página da Aportou.',
          ],
        },
        {
          kind: 'p',
          html: 'Sobre o ChatGPT: em dezembro de 2026, a página de ajuda da OpenAI cita os planos <strong>Business, Enterprise e Edu</strong>, no navegador. Se a opção de adicionar um servidor não aparecer na sua conta, use o Claude. Quem prefere não ligar assistente nenhum conversa com a IA da Aportou, que vem na mesma assinatura.',
        },
      ],
    },
    {
      id: 'sec-6',
      title: 'É seguro? A IA pode mexer no meu dinheiro?',
      blocks: [
        {
          kind: 'p',
          html: 'Não. O acesso é <strong>somente leitura por design</strong>: o Aportou MCP responde consultas (posições, proventos, cotações, teses, notícias) e não executa nenhuma ação. Não existe ferramenta de compra, venda ou transferência. A IA enxerga a carteira, mas não toca nela.',
        },
        {
          kind: 'p',
          html: 'Você também controla o escopo: pode liberar só o mercado e as teses e deixar a carteira de fora, ou desligar tudo num clique. E a chave é revogável a qualquer momento: gerar uma nova invalida a anterior em até um minuto.',
        },
      ],
    },
  ],
  cta: {
    title: 'Coloque a sua carteira dentro da sua IA',
    subtitle: 'Gere a chave do Aportou MCP e conecte ao Claude ou a outro assistente compatível.',
    to: '/mcp',
  },
  faqTitle: 'Perguntas frequentes',
  faq: [
    {
      q: 'O ChatGPT consegue ver a minha carteira brasileira?',
      a: 'Pelo recurso oficial da OpenAI, não: o ChatGPT Finances funciona via Plaid e cobre instituições dos Estados Unidos. Dá para ligar um servidor de dados, como o Aportou MCP, mas a opção depende do seu plano no ChatGPT. No Claude e no Raycast, o caminho é direto.',
    },
    {
      q: 'Preciso pagar alguma coisa?',
      a: 'A chave vem com qualquer conta da Aportou, e com ela cotações, teses e notícias já respondem. Para a IA ler a sua carteira, você conecta os seus bancos na Aportou, e essa conexão faz parte da assinatura.',
    },
    {
      q: 'A IA pode comprar ou vender por mim?',
      a: 'Não. O acesso é somente leitura: a IA consulta posições, proventos, cotações, teses e notícias, mas não executa nenhuma ordem. Não existe ferramenta de escrita na chave pessoal.',
    },
    {
      q: 'Como eu desconecto?',
      a: 'Em Configurações, na seção MCP: desligue o interruptor, gere uma nova chave (a antiga para de valer) ou desligue escopos individuais, como a carteira, mantendo o resto. A mudança vale em até um minuto.',
    },
    {
      q: 'Que dados a IA passa a acessar?',
      a: 'Só o que a sua chave permitir, por escopo: carteira (posições, saldo e proventos, somente leitura), mercado (cotações e fundamentos da B3), teses da Aportou e notícias com a análise da Aportou. Cada escopo tem o próprio interruptor.',
    },
  ],
  related: ['Open Finance: sua carteira está espalhada?', 'Como montar uma carteira de investimentos'],
}
