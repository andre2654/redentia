# Home nova do visitante (14/12/2026)

A home de quem ainda não entrou, no visual da branch (papel claro, serifa leve, o céu) com a
clareza das referências que o dono mandou (AbacatePay, Ramp, Decade, Pierre). O desenho é o do
canvas "Aportou · Home e carteira, direção nova". Quem já entrou continua vendo a home de antes.

## Atualização de 15/12

A abertura combina o filme de 52 segundos com uma pergunta respondida. A pessoa pode trocar de assunto sem assistir ao filme. A linha de atrito sob os botões foi removida. O quiz preserva o tema, mostra uma conversa antes do cadastro e reage com as figurinhas do chat. Veja o [plano e os critérios de avaliação](plano-b2c-10.md).

## Direção original de 14/12

- A primeira dobra passa os 2.000 cenários, mostra o produto e tem uma ação só: "Conectar minha
  carteira". O título é dele: "Sua carteira é boa? Testamos em 2.000 cenários".
- A palavra é "cenários", não "futuros".
- A seção dos 2.000 é grande e se explica pelo gráfico, com menos texto e menos botão: uma frase
  de resposta e um controle de três posições.
- Embaixo do botão, só "Você desconecta quando quiser."
- Robusta e veloz, para a navegação ficar fluida.

## Onde está

| Peça | Arquivo |
|---|---|
| Invólucro, classes comuns (`hn-*`) e o preload da serifa | `app/components/home/HomeNova.vue` |
| Título, botões, conversa sobre o céu e faixa dos bancos | `HomeNovaAbertura.vue` |
| Os 2.000 cenários com o controle | `HomeNovaCenarios.vue` |
| Quatro exemplos, com seletor no celular | `HomeNovaGrade.vue` |
| Passos, perguntas, ferramentas e chamada final | `HomeNovaFim.vue` |
| Mapa, newsletter e políticas | `app/components/nu/NuFooterAportou.vue` |
| O leque em SVG | `HomeNovaLeque.vue` |
| Os dados do leque (gerados) | `app/content/home/leques.ts`, `leques-outros.ts` |
| Conversas de exemplo | `app/content/home/conversas.ts`, `app/components/assinatura/ConversaAportou.vue` |
| Questionário e resultado | `app/components/assinatura/AssinaturaQuiz.vue`, `AssinaturaQuizRetrato.vue`, `app/utils/quizAssinatura.ts` |
| A carteira de exemplo e o destino do botão | `app/content/home/exemplo.ts` |
| Cores e fontes | bloco "A home nova do visitante" em `tokens.css`; Newsreader em `fontes.css` |

## Ajustes de 15/12

A abertura mantém o título e a ação principal. A pessoa pode comparar três conversas
de exemplo ou abrir o WhatsApp com uma pergunta pronta. O link não envia mensagens.
Na terceira pergunta, a demonstração acompanha o interesse indicado na segunda.
A escolha muda o exemplo do resultado. A autorização de envio continua separada.
Os avisos de proventos aparecem no WhatsApp e o resumo das 7h30 chega por e-mail.

O chat do site fica no fluxo da página depois dos quatro exemplos. No celular, a pessoa troca de exemplo sem percorrer os quatro. A home e o quiz usam a mesma referência de saldos e proventos em `app/content/home/exemplo.ts`. O mapa do rodapé abre por grupo em telas de até 780 px.

O gráfico mostra os três valores e os casos de perda antes das curvas, inclusive no celular.
Para refazer os leques e o resumo usado no questionário, rode a partir desta pasta de trabalho
do frontend, ajustando o caminho para a raiz do Backend conforme necessário.

```sh
python3 docs/aportou/direcao-nova/gerar_leques.py ../../Backend
```

O gerador usa PHP local ou a imagem Docker local `redentia-php-test`. O arquivo
`cenarios.php` chama o `MonteCarloEngine` com semente fixa e retornos sintéticos,
sem acessar contas. São 2.000 caminhos de 60 meses por perfil. A geração confere os
percentis 10, 50 e 90 no fim do período. No exemplo equilibrado, 1.638 caminhos terminam
acima do saldo inicial e 362 abaixo. O resumo em `app/content/home/resumo.ts` permite
usar os mesmos valores no resultado sem carregar os desenhos da home.

## Por que é rápida

- A demonstração sai no HTML, sem consulta à carteira. Só o clique em “Testar no WhatsApp” verifica se o canal aceita visitantes.
- Os gráficos são SVG desenhado de antemão. Os dois leques que só aparecem no clique ficam num
  pedaço à parte, baixado quando a seção se aproxima da tela.
- A capa do vídeo pesa 72 KiB. O MP4 (960 × 540, 5,4 MiB) só é solicitado no play. O servidor de arquivos deve aceitar pedidos HTTP Range para avançar no filme.
- As figurinhas vêm de `chat-service/assets/figurinhas`. O fluxo exibe a animação por até quatro segundos e usa o PNG quando a pessoa prefere movimento reduzido.
- A serifa é um arquivo de 22 KB (o corte de título no peso 300), com preload só na home.
- O que fica abaixo da dobra usa `content-visibility: auto`.
- Os botões são `<NuxtLink>`: o `/assinar` já está baixado quando a pessoa clica.
- A faixa do mercado embaixo do topo saiu do Início (com ou sem sessão).

## O que mudou para a busca

Igual à produção: `title`, descrição, canônico e os quatro blocos de dados estruturados (o
FAQPage usa as mesmas perguntas, `MERCADO_FAQS`).

Diferente, para o dono confirmar antes de ir ao ar:

- O H1 e os H2 são novos.
- Saíram da home do visitante "O dia no mercado" e "Os rankings". Os links para as ferramentas e
  para os rankings continuam (lista de ferramentas e "Mais procuradas"); os sete links para páginas
  de ativo que vinham dentro dos rankings saíram.
- As respostas do FAQ continuam no HTML. A página abre com todas recolhidas e inclui uma pergunta sobre o WhatsApp.

## Validação e próximos passos

- Testes locais com `npm test` e compilação de produção com `nuxt build`.
- Percurso em Chromium de 320 a 1.920 px até o formulário de dados, com respostas de
  autenticação e assinatura simuladas. Sem envio de WhatsApp, cadastro real ou cobrança.
- Ainda falta testar em Safari e aparelho físico e validar os canais com uma conta de teste.
- Acompanhar `whatsapp_exemplo` e `whatsapp_abrir` em conjunto com o início e a conclusão
  do questionário. Para avaliar o impacto, comparar versões pela primeira carteira conectada
  por visitante e pelo retorno na primeira semana. Abrir o link não confirma conversa.
- A página ainda não inclui depoimento de cliente.
