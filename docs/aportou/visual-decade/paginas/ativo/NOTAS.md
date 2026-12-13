# Família do ativo: notas

Cinco protótipos das páginas que chegam do Google com o nome do papel, na identidade nova. Exemplo: PETR4
e o Tesouro Prefixado 2029 (`tesouro-prefixado-2029`, slug lido do código e do site).

Para ver: `node servir.mjs 3514` desta pasta e abrir `http://localhost:3514/<pagina>/`.

## A ideia da família

O assunto é o papel, e a abertura nasce dele. Na primeira rodada as cinco abriam no mesmo céu com a serra;
o dono pediu que o horizonte não fosse o topo de toda tela. Desde a segunda rodada (12/12) o céu ficou só
no fecho, e cada página abre com uma cena própria do repertório da skill, sem repetir dentro da família
(ver "Aberturas" logo abaixo). Em todas, o número que a pessoa veio buscar fica gigante no topo, e há uma
escolha só (período, valor ou quantidade) que muda a cena inteira.

Depois da abertura, cada página segue o mesmo ritmo: o cartão branco sobre a bandeira de faixas (a
ferramenta), um convite (uma ideia e um botão), o índice, a biblioteca em capítulos (papel e painel
alternados, texto longo em sanfona, perguntas em lista de fios) e o fecho ao entardecer com o logo.

## Aberturas (segunda rodada, 12/12)

| Página | Abertura | Por que nasce do assunto |
|---|---|---|
| ativo-petr4 | **Papel e número.** Papel claro; à esquerda o preço R$ 39,84 gigante em tinta, a linha do dia, 12 meses e Ibovespa, e a escolha 1M/6M/12M/5A; à direita a linha do preço em tinta com um véu azul e quente, as máximas e mínimas de 52 semanas em fio pontilhado e a etiqueta preta "Hoje R$ 39,84"; o mouse mostra preço e dia. | A pergunta da página é "quanto vale e como andou": o número e a linha do preço, calmos, em papel, como a Decade faria. |
| dividendos-petr4 | **A linha do tempo, na noite.** Uma régua do tempo cruza a tela; cada data com é uma luz do tamanho do que pagou (com o valor em cima) e um arco desce dela até cada dia de pagamento (tracejado quando ainda vai cair); um pulso de luz corre pela régua; "hoje" é um fio pontilhado. 12 meses ou 5 anos (22 datas com, com o valor ao passar o mouse). | Provento é calendário: a data com e o dia em que o dinheiro cai. O arco mostra as duas datas de uma vez, o que a tabela só diz em duas colunas. |
| quanto-rende-petr4 | **A conversa.** A pergunta da página vira o balão da pessoa ("Quanto R$ 1.000 em PETR4 teriam recebido de proventos em 12 meses?"); a Aportou (a bandeirinha no ladrilho azul) responde com R$ 122,13 gigante, a linha e uma luz por provento com o valor para aquele dinheiro, e a nota "é uma conta, não uma recomendação". "E se fossem R$ 5 mil…" troca o balão, a Aportou pensa um instante e responde de novo. | "Quanto rende" é uma pergunta que a pessoa faz; a resposta com número é o que a Aportou faz na conversa. |
| imposto-de-renda-petr4 | **A matriz.** 2026 dia a dia, uma linha por mês, um ponto por dia (os que ainda vêm mais apagados, hoje num anel); os sete dias em que PETR4 pagou acendem em azul, do tamanho do que pagaram, e cada linha termina na soma do mês para a quantidade escolhida (100, 500, 1.000 ou 5.000 ações). O mouse acende a linha do mês e mostra o pagamento. | Declarar é olhar o ano-calendário inteiro e somar o que caiu em cada mês. |
| quanto-rende-tesouro | **A noite em faixas.** As barras grossas da bandeira (as da carteira e da conversa) são a própria conta: cada barra é um dia entre hoje e 01/01/2029, da altura do valor bruto pela taxa de hoje; a ponta quente de cada barra é o IR daquele dia e encolhe em degraus onde a alíquota cai (22,5%, 20%, 17,5%, 15%, escritas em cima de cada trecho); a última barra, branca, é o vencimento. | O prefixado não tem serra nem surpresa: é uma subida lisa, e a única coisa que muda no caminho é a mordida do imposto. |

As cinco usam papel e tinta ou a noite azul da conversa, a serifa leve, a bandeira (no avatar e nas
faixas) e a luz. Três em papel e duas na noite, alternando: papel, noite, papel, papel, noite.

Código: `_montar/aberturas.py` (o HTML das cinco cenas; o texto de busca entra como veio),
`_comum/aberturas.css` (prefixo `ab-`) e `_comum/aberturas.js` (`AV.linhaPreco`, `AV.reguaProventos`,
`AV.matrizAno`, `AV.faixasConta`; a conversa mora no `pagina.js` do quanto rende). A serra antiga
(`AV.paisagem` em `base.js`) não é mais usada no topo; ficou no arquivo, com o céu, que o fecho usa.

## O que cada página virou

### ativo-petr4 (`/asset/PETR4`)
- Topo: papel e número (ver Aberturas).
- Cartão: Preço teto (Bazin, com a régua hoje até o teto), Proventos (as cinco datas com dos 12 meses em gotinhas) e Números da PETR4.
- Convite: os 2.000 cenários no escuro ("Você já sabe como PETR4 andou. E a sua carteira?").
- Biblioteca: A empresa (Sobre e Indicadores em linhas de fio), Proventos (barras por ano, a tabela dos 12 meses e a conta do provento ao teto), Perguntas (10, com oito à mostra, e as empresas do setor com a serrinha), Mais sobre PETR4 (seis sanfonas: resumo, números, a máquina de dividendos, o que a Aportou vê com a tese e os riscos, notícias e a cadeia de fornecedores e clientes).

### dividendos-petr4 (`/dividendos/PETR4`)
- Topo: a linha do tempo na noite (ver Aberturas); 5 anos somam R$ 37,49 em 22 datas com.
- Cartão: O que pagou em 12 meses, com os cinco números numa fileira e as barras de 2021 a 2026.
- Convite em papel: a bandeira-rio e o texto do próprio site ("Veja esses proventos na sua carteira").
- Biblioteca: Pagamentos (o próximo, os 81 pagamentos com doze à mostra, os já anunciados, outras empresas do setor), Datas e valores (os seis blocos em sanfona), Entender (os três textos), Dúvidas (11 perguntas), Ir além (os oito cartões, a análise completa, veja também e as fontes).

### quanto-rende-petr4 (`/quanto-rende/PETR4`)
- Topo: a conversa (ver Aberturas).
- Cartão: Aplique um valor, com o campo livre, os mesmos quatro atalhos, os três resultados e a nota da unidade inteira refeita a cada valor.
- Convite: os 2.000 cenários. Biblioteca: Como a conta é feita (aberta), as 3 perguntas, Continue a leitura e Veja também.

### imposto-de-renda-petr4 (`/imposto-de-renda/PETR4`)
- Topo: a matriz de 2026 (ver Aberturas).
- Cartão em duas colunas: Onde PETR4 entra em Bens e Direitos, e a tabela dos sete pagamentos de 2026 com uma coluna nova, "Para N ações", e o total.
- Convite em papel ("Toda a sua carteira, em um só lugar"). Biblioteca: O imposto (dividendos, JCP e ganho de capital em sanfona), as 4 perguntas, Continue a leitura.

### quanto-rende-tesouro (`/quanto-rende/tesouro/tesouro-prefixado-2029`)
- Topo: a noite em faixas (ver Aberturas); o mouse numa barra mostra o bruto pela taxa de hoje, a data, os dias, a alíquota e o líquido.
- Cartão: Aplique um valor, com o campo, os atalhos, os cinco resultados e as notas (fórmula, preço unitário, Selic, a regra do IR).
- Convite: os 2.000 cenários. Biblioteca: as 3 perguntas, Continue a leitura e Veja também.

## Como o texto de busca foi copiado

`_montar/extrair.mjs` lê as páginas salvas de aportou.com.br (11/12/2026, em `_montar/fonte/`) e
escreve `_montar/conteudo/*.json`; `_montar/montar.py` monta as páginas e **confere** a cada execução:
os H1, H2 e H3 na mesma ordem da origem, o `title` igual, o mesmo número de perguntas e todos os links
internos presentes. O `<head>` (title, description, canonical, og, twitter e os JSON-LD) é copiado tag a
tag. Para reconstruir: `node ../paginas/ativo/_montar/extrair.mjs` de `_design-aportou/tools`, depois
`python3 montar.py` de `_montar`.

## Números

Os números são do site em 11/12/2026 e valem como exemplo. A linha do preço do ativo é uma ilustração (pontes
de semente fixa presas às âncoras que o próprio texto dá: fechamento, anterior, 12 meses, mínima e
máxima de 52 semanas); está marcada embaixo do topo. As luzes da linha do tempo, da conversa e da matriz são os proventos reais
da tabela da página. As barras do Tesouro não são ilustração: são a conta, com a taxa de hoje.

## Decisões que são do dono

- **"grátis", "cartão" e "cobrança" no JSON-LD `Organization`** de todas as páginas ("Os 3 primeiros dias são grátis; o cartão é pedido no começo e a primeira cobrança vem no fim do teste"). Não aparece na tela, mas é texto que o Google lê; ficou como está.
- **"Criar conta grátis"** do topo do site virou "Criar conta" no menu.
- **O H2 do rodapé "O mercado da semana, num e-mail só."** (newsletter, comum a todo o site) não entrou: o fecho é o fim da página, sem rodapé. Se o site mantiver a newsletter, decidir onde ela mora.
- **Interface do site que saiu do protótipo**: Compartilhar, Seguir a PETR4 (com "O aviso chega no resumo das 19h."), os botões "Ver a conta das vendas/do custo" e "provas" da cadeia, os números repetidos do topo de dividendos (DY, cotação, próximo, cada um com a fonte, que foram para o pé do cartão).
- **Frases do topo que viraram forma**: "R$ 1.000,00 em PETR4 teriam recebido, em 12 meses," e "R$ 1.000,00 no Tesouro Prefixado 2029. Líquido de IR:" ficaram só para leitor de tela (a pílula e a linha dizem o mesmo); "Petrobras · PETR4. Os proventos…" e "Tesouro Direto · Taxa de hoje…" foram para cima do título do cartão.
- **O que é novo e não existe no site**: a escolha de quantidade de ações e a coluna "Para N ações" no IR (a conta supõe a mesma quantidade o ano todo, e o topo diz isso); a soma de 5 anos nos dividendos; os períodos 1M, 6M e 5A da linha do preço; os arcos da data com ao pagamento; a soma por mês na matriz do IR; o valor de cada barra do Tesouro ao passar o mouse, que mostra o valor bruto pela taxa de hoje em cada dia (a legenda diz que vender antes sai pelo preço do dia). Confirmar se querem levar.
- **O convite do meio** é a cena dos 2.000 no ativo, no quanto rende e no Tesouro, e um convite em papel com a bandeira-rio nos dividendos (com o texto do próprio site) e no IR. Os títulos do convite e do fecho são parágrafos em serifa, não H2, para o esboço de títulos da página não mudar.
- **O aviso regulatório** ("A Aportou não é corretora nem consultoria de valores mobiliários") segue fora do protótipo, como na skill; no site, decidir onde mora.

## O que foi verificado

- Validador da skill, seis tamanhos cada, última rodada (12/12, depois das aberturas novas): **0 achados nas cinco páginas** (relatórios e fotos em `<pagina>/validacao/`).
- Aberturas olhadas em 390, 768, 844 deitado, 1180, 1440 e 1920, e usadas com clique e mouse: 5A no ativo, 5 anos nos dividendos (R$ 37,49, 22 datas com, dica com data com e pagamento), R$ 10 mil na conversa (R$ 1.221,34), 1.000 ações na matriz (R$ 2.981,40; fevereiro R$ 471,60), R$ 5 mil no Tesouro (R$ 6.303,02). Corrigido depois de olhar: linha com ponto no começo quando quebrava (virou falas empilhadas), luzes da conversa encostando na linha, eixo do Tesouro em cima da legenda, escolhas esticadas no tablet.
- `montar.py` confere a cada montagem: títulos na ordem da origem (21, 25, 10, 12 e 11), title, perguntas (10, 11, 3, 4, 3) e links.
- As contas, clicando de verdade: R$ 10 mil em PETR4 dão R$ 1.221,34 (251,0040 ações; a nota da unidade inteira vira 251 ações, sobra R$ 0,16); R$ 2.500 digitados dão R$ 305,33; R$ 5 mil no Prefixado 2029 dão R$ 6.532,96 brutos e R$ 6.303,02 líquidos; 1.000 ações no IR dão R$ 2.981,40; 5 anos nos dividendos somam R$ 37,49 em 22 datas com. Os valores de R$ 1.000 batem com os do site (122,13; 121,64; 1.260,60; 45,99).
- Fotos olhadas: topo em 390, 768, 844 deitado, 1180, 1440 e 1920; cartões, biblioteca e fecho em 1440 e 390. Corrigido depois de olhar: etiqueta do Tesouro que saía da tela no celular (a serra agora encolhe para caber), rótulo de alíquota embaixo da etiqueta, marca de ilustração que sumia no celular (entrou uma linha curta), rótulo em mono com frase longa no cartão (virou texto comum).

## O que ficou abaixo do resto

- A série do preço é desenhada, não real; com a série real a linha pode perder o pico de R$ 59,79 que o texto cita.
- Em 5 anos, a linha do tempo dos dividendos tem 22 luzes sem valor escrito (só ao passar o mouse); no celular, sem mouse, o valor de cada uma não aparece.
- A matriz do IR no celular tem pontos de 3 px: lê-se como textura; o dado está nos pagamentos e nas somas de cada mês.
- "O que a Aportou vê." e "De quem a Petrobras compra" são densos mesmo dentro da sanfona; mereceriam uma peça própria (a cadeia como dois rios de empresas, por exemplo).
- A conta do IR supõe a mesma quantidade de ações o ano todo; está dito no topo, mas é a peça mais frágil.

## Não testado

Trackpad real, Safari e celular físico.
