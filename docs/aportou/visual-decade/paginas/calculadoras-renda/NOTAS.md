# Calculadoras de juros e renda fixa, na identidade da Aportou

Sete protótipos, cada um em `<pagina>/index.html` (um arquivo só, sem dependência fora dele além das
fontes do Google). Para ver: `node servir.mjs 3512` nesta pasta e abrir `http://localhost:3512/<pagina>/`.

Todos partem da calculadora de preço teto aprovada (`assets/calculadora` da skill): o cartão branco
sobre a bandeira de faixas, a biblioteca de busca em capítulos com sanfonas, a banda escura dos 2.000
cenários e o fecho no céu do entardecer com o logo grande. **O topo no céu saiu em 12/12** (segunda
rodada, abaixo): cada página abre agora com uma cena própria, tirada do assunto dela.

## Aberturas próprias (12/12, segunda rodada)

O dono pediu que o céu com o horizonte não fosse a abertura de toda página. O céu ficou só no fecho.
Cada página abre com uma cena diferente do repertório da skill; nenhuma se repete na família. Todas
mostram o número (ou a escolha) sem rolar e a pílula muda a cena inteira de uma vez.

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| calculadoras | **A matriz**, em papel: o título grande à esquerda e as doze calculadoras em doze ladrilhos, cada um com a curva da sua conta. "Quero saber [quanto rende, quanto guardar, até quanto pagar]" acende os ladrilhos que respondem e o botão "Abrir a conta" leva ao primeiro (marcado pela bandeira-rio). | O índice é uma escolha entre doze contas; a cena é a própria escolha. |
| juros-compostos | **A noite em faixas**: o valor final gigante em branco sobre a noite azul e, embaixo, uma faixa por ano (por mês até 24 meses), o bolso em branco embaixo e os juros na cor da bandeira-rio em cima. Um brilho passa pelas faixas; o mouse numa faixa mostra o ano, o saldo e os juros. | Juros compostos é a bola de neve: as últimas faixas são quase só juros, e isso se vê sem ler nada. |
| cdb | **A linha do tempo**, em papel quente: o líquido gigante à esquerda, a pílula à direita e, embaixo, uma régua de dias com a escada do IR (22,5%, 20%, 17,5%, 15%), o IOF hachurado nos primeiros 30 dias e um fio de luz no dia do resgate. Na LCI e na LCA a escada desce até sumir. | O que muda o líquido de um CDB é o tempo: o degrau do IR e o IOF. |
| cdi | **A palavra como janela**, em papel: o líquido enorme é a janela; por dentro dos algarismos o dinheiro sobe mês a mês em azul, e o fio branco tracejado é o que você investiu. Trocar o percentual do CDI enche mais ou menos o número. | A pergunta é "quanto rende"; a resposta é o número, e o rendimento aparece dentro dele. |
| selic | **Gotas de luz**, na noite: texto à esquerda, e à direita cada mês do Tesouro Selic é uma gota que cai até o líquido daquele mês, do tamanho do que rendeu; a poupança com o mesmo dinheiro é um fio pontilhado. O mouse acende uma gota (mês, líquido, quanto rendeu). | O Tesouro Selic rende pingando, dia a dia; as gotas maiores no fim são os juros sobre juros. |
| quanto-investir | **Papel e número**: o quanto guardar por mês, enorme em tinta, e ao lado a meta como um copo que enche, o bolso em tinta embaixo, os juros na bandeira-rio em cima, um risco por ano e o fio de luz da meta no alto. Os estados "já passa da meta" e "chega lá sem guardar" mudam os rótulos do copo. | A página é sobre uma meta; o copo mostra quanto dela sai do bolso e quanto os juros enchem. |
| aposentadoria | **A conversa**, na noite azul da conversa do produto: a pergunta da página é a mensagem da pessoa ("Tenho 35 anos e guardo R$ 2.000 por mês. Quero viver com [R$ 3, 5, 10 mil] por mês, a partir dos [55, 60, 65]. Quanto preciso ter?"), com as escolhas dentro do balão, e a Aportou responde com o número, o veredito (sobra ou falta) e "é uma conta, não uma recomendação". Trocar a escolha faz a resposta "pensar" e voltar. | Aposentadoria é a pergunta mais pessoal da família; ela vira conversa, como no produto. |

Como foi feito: `base.js` ganhou `AD.abertura(fn)`. As contas de cada página continuam chamando
`AD.desenharSerra(cfg)` com os mesmos números (e alguns campos a mais, como os dias do CDB e a meta);
quando a página registra uma abertura, é ela que recebe a conta e desenha a cena. O estilo comum das
aberturas (o palco, a pílula em papel `.ab-troca`) está no fim de `base.css`; o de cada uma, no `CSS` do
`paginas/<pagina>.py`, e o desenho no começo do `paginas/<pagina>.js`. A serra no céu continua no código
da base (é a da calculadora de preço teto), mas nenhuma página desta família a usa mais.

## Como foi montado (para refazer)

- `_gerar/extrair.mjs` lê o HTML do servidor das páginas atuais (aportou.com.br, baixado em 11/12/2026
  sem JavaScript) e grava `_gerar/fonte/<pagina>.json`: title, metas, JSON-LD, H1, trilha e cada bloco
  (H2, parágrafos, tabelas, fórmulas, perguntas, links) já limpo. Nada de texto de busca foi redigitado.
- `_gerar/gerar.py` monta as páginas com `base.css` e `base.js` (céu, faixas, serra genérica, leque,
  serrinha, listas) e o topo, o cartão e a conta de cada página em `_gerar/paginas/<pagina>.py/.js`.
  No fim confere, contra a página atual, o `title`, a lista e a ordem de todos os H1, H2 e H3 e os links
  internos. Rode `python3 _gerar/gerar.py`.
- As contas são as do site, portadas sem os tipos: `utils/juros-compostos.ts` (com o padrão e os
  limites de `useJurosCompostos.ts`), `utils/rendaFixa.ts`, `utils/cdi.ts`, `utils/selic.ts`
  (em `_gerar/rendafixa.js`), a matemática de `QuantoInvestirCalc.vue` (taxa anual ÷ 12, como o site)
  e a de `CalcRetirementSection.vue` com `utils/aposentadoria.ts`. Os links de sempre (`?initial=…`,
  `?valor=…`, `?goal=…`, `?age=…`) abrem a conta preenchida.

## O que cada página virou

Uma linha por cena, de cima para baixo.

**calculadoras** (o índice)
- Abertura (desde 12/12): a matriz das doze calculadoras em papel, com a pílula "Quero saber…" e "Abrir a conta" (ver "Aberturas próprias"). Antes era o céu com a serra.
- Cartão sobre a bandeira de faixas: as doze calculadoras numa lista de fios, cada linha com o H2 de sempre, o texto e a serrinha da sua conta.
- Biblioteca em três capítulos (Por que usar, Guia, Boas práticas), uma coluna de leitura; "Veja também" no pé.
- Fecho no entardecer com "Pronto pra começar a investir?" e "Conhecer a plataforma".

**juros-compostos**
- Abertura (desde 12/12): a noite em faixas, o valor final gigante e uma faixa por ano (bolso e juros). Pílula: "Guardando [R$ 200 | R$ 500 | R$ 1.000] por mês, por [10 | 20 | 30 anos]". Antes era o céu com a serra.
- Cartão: os quatro números do site (valor final, investido, juros, em dinheiro de hoje), a barra que reparte bolso e juros, "Usar os meus números" (inicial, aporte, taxa ao ano/ao mês com a equivalente, prazo em anos/meses, inflação, correção do aporte), a "Tabela de juros compostos ano a ano" viva (mês a mês até 24 meses) e o "Copiar o link desta conta".
- Entender: a primeira sanfona aberta e a fórmula com os números da conta de cima (C, P, i, n e as duas parcelas); o resto em sanfona.
- Banda escura dos 2.000 cenários com o H2 "Veja como essa conta se adapta à sua vida.".
- Por cenário: os 11 cenários populares, cada um com a serrinha daquela conta (saldo e fio do investido).
- Tirar dúvidas: as 19 perguntas, oito à vista. Ir além: outras calculadoras, veja também, a fonte.
- Fecho com "Quer acompanhar seus investimentos reais?".

**cdb**
- Abertura (desde 12/12): a linha do tempo, o líquido gigante (R$ 11.126) e a régua de dias com a escada do IR, o IOF e o dia do resgate. Pílula: "R$ 10 mil em [CDB | LCI ou LCA] por [6 meses | 1 ano | 2 anos]". Antes era o céu com a serra.
- Cartão: "A conta do CDB" (bruto, IR, líquido, rentabilidade), a equivalência CDB × LCI, os números próprios (valor, prazo em dias/meses/anos, CDB/LCI, % do CDI/pré/IPCA+, CDI, IPCA, Selic meta, TR com a fonte de cada um) e a tabela CDB, LCI e poupança no mesmo prazo.
- Entender: a peça viva é a escada do IR com o prazo da conta acesa; depois as sanfonas. Dúvidas, banda escura com "Quer ver os seus investimentos num lugar só?", Ir além.

**cdi** e **selic** (irmãs)
- Abertura (desde 12/12): CDI, a palavra como janela (o líquido com o rendimento por dentro dos algarismos); Selic, as gotas de luz (um mês por gota, a poupança em fio pontilhado). As pílulas são as mesmas: "… a [90% | 100% | 110% | 120%] do CDI" e "… por [1 | 2 | 5 | 10 anos]". Antes as duas abriam no céu com a serra.
- Cartão: a conta do site (investido, bruto, IR ou IR e custódia, líquido), a comparação com o título isento (CDI) ou com a poupança e o CDB (Selic), os números próprios e "Quanto você teria se resgatasse antes" (resgate de verdade em cada marco).
- Biblioteca: Entender, Tirar dúvidas, a banda escura, Ir além.

**quanto-investir**
- Abertura (desde 12/12): papel e número, o aporte gigante (R$ 1.780 /mês) e a meta como um copo que enche (bolso, juros, um risco por ano, o fio da meta). Pílula: "Para juntar [R$ 100 mil | R$ 500 mil | R$ 1 milhão] em [5 | 10 | 20 anos]". Antes era o céu com a serra.
- Cartão: guardar por mês, do seu bolso, os juros fazem, a meta; a barra bolso × juros; os números próprios; "E se…" (20% a mais, 20% a menos, 2 anos a mais), como no site. Os estados "já passa da meta" e "chega lá sem guardar" funcionam.
- Banda escura logo depois do topo (é a primeira chamada da página atual). Por meta (as metas populares com serrinha e o fio da meta), Entender (com a fórmula PMT viva), Planejar, Tirar dúvidas, Ir além. Fecho com "Acompanhe suas metas na Aportou".

**aposentadoria**
- Abertura (desde 12/12): a conversa. A pergunta é a mensagem da pessoa, com as escolhas dentro do balão ("Quero viver com [R$ 3 mil | R$ 5 mil | R$ 10 mil] por mês, a partir dos [55 | 60 | 65]"), e a Aportou responde com o patrimônio necessário gigante, o que você terá e se sobra ou falta. Antes era o céu com a serra.
- Cartão: precisa ter, terá, sobra ou falta, investido até lá; a frase do site e quanto o patrimônio dura; os quatro números da frase e as seis premissas fechadas; "E se…" (parar 3 anos depois, guardar 20% a mais, viver com 80%, sacar 4%).
- Banda escura logo depois do topo. Viver de renda (com a conta renda × 12 ÷ taxa viva para a renda escolhida), Por cenário (com serrinhas), Entender, Planejar, Tirar dúvidas, Ir além. Fecho com "Acompanhe seus investimentos pra aposentadoria".

## O que foi verificado

- Texto de busca: para as sete páginas, o script confere que o `title`, a lista e a ordem de todos os
  H1, H2 e H3 batem com a página atual (19 a 30 títulos por página) e que nenhum link interno do
  conteúdo sumiu. Metas, canonical e JSON-LD (inclusive o FAQPage) foram copiados do HTML atual.
  O único link que não veio é o `/institucional/privacy` do formulário "Guardar esta conta" (é do
  formulário de cadastro, não do texto). A trilha visível do site virou só leitor de tela, como na
  calculadora de preço teto; ela continua no BreadcrumbList.
- Contas: conferidas contra a página no ar com os mesmos números. Juros: R$ 1.000 + R$ 500 a 1% ao mês
  por 12 meses dão R$ 7.468,08; o padrão dá R$ 412.335 e R$ 228.300 em dinheiro de hoje. CDB:
  R$ 11.126,13 e equivalência de 83,39% do CDI. CDI: R$ 25.789,55. Selic: R$ 25.759,33, custódia de
  R$ 30,23. Quanto investir: R$ 1.780 por mês. Aposentadoria: precisa de R$ 2.713.765, terá
  R$ 3.256.514. Os links antigos com parâmetros abrem a conta preenchida.
- Validador da skill nos seis tamanhos, e as fotos olhadas (computador, notebook baixo, tablet,
  celular em pé e deitado). Uso real por script: pílulas, campos, unidades, estados de erro e de
  "já passa da meta", sem erro de console.

## Achados que ficam, de propósito

- **"grátis"/"gratuito" em texto de busca** (o validador marca como grave): o H2 "Simulador de Aporte
  Mensal grátis e online" (quanto-investir), o H2 "Simulador de Aposentadoria grátis e online"
  (aposentadoria) e o H3 "100% gratuito" (índice). Ficaram como estão, pela regra de não mexer no texto
  de busca. Também ficaram "gratuita(s)" nas metas description de várias páginas e no JSON-LD.
  **Decisão do dono:** trocar esses títulos no site ou mantê-los pela busca.
- Botões e chamadas foram trocados: "Criar conta grátis" virou "Criar conta" ou "Conectar minha
  carteira", e o texto das chamadas "Com a conta grátis da Aportou…" virou "Com uma conta na
  Aportou…". O H2 das chamadas ficou o mesmo.

## O que ficou abaixo do resto

- Aberturas (12/12): no celular deitado, a pílula do CDB, do quanto investir e da Selic fica no pé da
  primeira tela (o número aparece inteiro; a escolha, em parte). Na Selic de 10 anos as 120 gotas ficam
  pequenas e viram quase um fio; a diferença de tamanho só aparece bem em prazos curtos. No CDB com a LCI,
  a régua fica quase vazia de propósito (a escada some), com a frase dizendo por quê. A cena de juros
  compostos e a da Selic usam a noite, como a conversa da aposentadoria: três aberturas escuras e quatro
  em papel, cada uma com outra forma.
- O "Abrir a conta" do índice e os ladrilhos levam às calculadoras do site; as de ações, IR e dividend
  yield não são desta família e não foram refeitas aqui.
- As páginas de quanto investir e aposentadoria têm muitas sanfonas (13 e 14 H2): mesmo em capítulos,
  a biblioteca é longa. É texto de busca; não cortei.
- O índice não tem número gigante: o título é a página. A pílula leva à calculadora e a paisagem
  mostra a conta de exemplo, marcada como ilustração.
- As serrinhas dos cenários sem número no link (ex.: "aposentar-com-1-milhao") usam os números que o
  título diz ou um aporte aproximado; são forma, não dado. As do índice são só formas.
- Selic: a comparação com a poupança e o CDB usa a poupança de 0,6447% ao mês e o CDI de 13,65%, os
  números que a página atual usou em 10/12/2026 (séries 195 e 4389 do SGS); o CDI e a Selic de 13,65%
  também. No site eles vêm do Banco Central na hora. A Selic meta da CDB ficou em 14,25% "é um
  exemplo", como a página atual mostra quando a série não responde.
- Não testado em trackpad real, Safari nem celular físico.

## Decisões que são do dono

1. Os títulos de busca com "grátis"/"gratuito" (acima).
2. Quanto investir usa a taxa anual ÷ 12 (o site herdou do app antigo), e a de juros compostos usa a
   taxa equivalente. As duas páginas dão números diferentes para a mesma conta. Mantive as duas como
   no site; vale decidir uma convenção.
3. Aposentadoria: o número grande é o patrimônio necessário com a renda corrigida pela inflação até
   parar (R$ 2,71 mi para R$ 5 mil hoje), enquanto o texto de busca e a description falam em
   R$ 1,5 mi pela regra dos 4% sem inflação. A peça "viver de renda" mostra as duas contas, mas o
   choque entre o topo e a description continua.
4. Alguns textos de busca trazem número sem fonte ou que não fecha com a conta da página (ex.: "aporta
   cerca de R$ 2.412 por mês" em quanto-investir, onde a fórmula dá R$ 2.441; "o mercado brasileiro
   rende historicamente entre 10% e 15%" no índice; "Ferramentas gratuitas" saiu do topo do índice
   por ser rótulo). Não mexi; vale revisar no site.
5. O aviso regulatório não está nos protótipos; no site ele precisa morar em algum lugar.
6. As chamadas do meio usam a banda escura dos 2.000 cenários, como a calculadora de preço teto; nas
   de CDB, CDI e Selic o rótulo é "A sua carteira", porque o texto fala de juntar os investimentos.

## Última validação (validar.mjs, seis tamanhos, depois das aberturas de 12/12, uma página por vez)

| Página | Achados | O que sobra |
|---|---|---|
| calculadoras | 6 | "gratuito" no H3 "100% gratuito" (texto de busca, um por tamanho) |
| juros-compostos | 0 | |
| cdb | 0 | |
| cdi | 0 | |
| selic | 0 | |
| quanto-investir | 6 | "grátis" no H2 "Simulador de Aporte Mensal grátis e online" |
| aposentadoria | 6 | "grátis" no H2 "Simulador de Aposentadoria grátis e online" |

Na rodada das aberturas o validador pegou, e foi corrigido: o percentual e o prazo dos degraus do CDB
encostados (e a etiqueta do resgate encostando na pílula no celular), a janela do número do CDI
invadindo a caixa do H1, e as três frases da resposta da aposentadoria partidas na mesma linha. As
fotos da primeira dobra foram olhadas nos seis tamanhos; daí saíram o eixo das faixas de juros sob a
pílula no notebook baixo, os rótulos do copo de quanto investir em cima da meta e o CDI baixo demais
no celular. Usado por script: todas as pílulas, o LCI no CDB, os estados de meta, o mouse nas faixas,
nos degraus e nas gotas, sem erro de console. Os relatórios ficam em `<pagina>/validacao/relatorio.html`.
