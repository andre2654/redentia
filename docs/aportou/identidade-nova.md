# A identidade nova (07/12/2026): a linguagem do canvas nas peças de base

O dono pediu o site inteiro na linguagem dos esboços do canvas (`_design-aportou/site-inteiro/` e `_design-aportou/convites-quiz/`). As medidas abaixo saíram do HTML dos quadros (Q1QuizResultado, C1Folha, C1Muro, S1Assinar, ZPrecoTeto, ZHomeVisitante, K1Carteira, R1Rankings, D1Dividendos, A1Ativo, Y1Busca, T5Conversa e os `_cel`). Leia junto com `moldura-nova.md` (a lateral, o azul, a conversa, a coluna).

Regra de uso: **use a peça de base ou a classe de `base.css`; não escreva botão, cartão, tabela ou título de seção à mão.** Se faltar uma variante, peça ao agente de base (seção 10).

Telas que servem de exemplo pronto: o resultado do quiz (`AssinaturaQuiz.vue` + `AssinaturaQuizRetrato.vue` + `AssinaturaCobranca.vue`), o bloco "O que é a Aportou" da home (`HomeSobre.vue`) e a preço teto de um papel (`CalcPrecoTetoTicker.vue`).

## 1. A linguagem em uma tabela

| Peça | Valor do canvas | Token / classe |
|---|---|---|
| Botão principal | pílula, degradê `#3B76F6 → #2563EB`, 600, seta simples 18px depois do rótulo; sombra `0 16px 30px -14px rgba(37,99,235,.85)` + fio claro no alto | `--nu-botao-azul`, `--nu-botao-sombra-g/m/p`, `.nu-botao` |
| Tamanhos | g 56px/17px · m 48px/15,5px · p 40px/14px | `NuBotaoSeta tamanho` ou `.nu-botao--m/--p` |
| Ação forte que não é compra | carvão `#111827`, 44 a 50px ("Avisar quando cruzar", "Seguir a PETR4") | `variante="carvao"`, `.nu-botao--carvao` |
| Secundária | branco, fio `#D9CDB9`, tinta carvão | `variante="contorno"`, `.nu-botao--contorno` |
| Sobre o azul | branco com sombra `0 10px 24px -12px rgba(8,24,90,.6)`; fantasma `rgba(255,255,255,.13)` + fio `.25` | `variante="creme"` / `.nu-botao--branco`, `.nu-botao--fantasma`, `.naz-botao` |
| Link de texto | 15px 600, cinza, sublinhado creme a 3px ("Agora não") | `.nu-link-sublinhado`; com seta: `NuLinkSeta` |
| "Ver todos" | 15px 600 azul, chevron | `.nu-secao__mais` (o chevron é da classe: não escreva o `<svg>`; num `<button aria-expanded>` ele aponta para baixo e vira) |
| Cartão | branco, raio 24, `0 0 0 1px rgba(17,24,39,.06), 0 12px 32px -18px rgba(12,21,36,.18)`, respiro 24 a 32 (20 no celular) | `.nu-cartao-b`, `--nu-cartao-sombra`, `--nu-r-cartao-g` |
| Cartão pequeno | o mesmo, raio 16 (calculadora da lista, chip de ativo) | `.nu-cartao-b--p`, `--nu-r-cartao-p` |
| Cartão sobre o azul | sombra longa e fria `0 30px 60px -30px rgba(12,28,80,.45)` | `.nu-cartao-b--azul`, `--nu-cartao-sombra-azul` |
| Folha, modal, balão | `0 32px 70px -24px rgba(12,21,36,.45)` | `--nu-cartao-sombra-folha` |
| Painel dentro do cartão | creme `#F9F3EC`, raio 16, fio `#E6D9C6` por dentro | `.nu-painel`, `--nu-painel`, `--nu-painel-fio` |
| Fio dentro do cartão | `#EFE5D7` | `.nu-fio`, `--nu-cartao-fio` |
| Selo pequeno | pílula 26px, 13px 600 ("Ilustração", "Bazin") | `.nu-pilula`, `--azul`, `--claro`; o `NuSelo` segue para tom semântico |
| Campo | pílula 48px, fio `#D9CDB9`, 16px, foco no anel cobalto de 3px | `.nu-campo`; o código de 6 dígitos num campo só: `.nu-campo--codigo` |
| Tabela | no cartão branco; cabeçalho 44px `#FBF7F2` 13px 600 cinza, sem caixa alta; linhas 56px, fio `#EFE5D7`; número à direita; linha marcada `#F3EBDF` | `.nu-tabela`, `CalcTableCard`, `tabela-mercado.css` |
| Sanfona / FAQ | cartão branco, respiro 28; pergunta 18px 600, linha 68px; "+" no círculo creme de 32px; resposta 17px cinza | `NuFaqAccordion` (`solto` sem o cartão), `NuAcordeao`, `NuMais` |
| Linha do tempo | ponto 12px (hoje: cobalto com halo `#DCE6FF`; depois: anel `#D9CDB9`), trilho 2px `#E6D9C6`, dia 14px 600, frase 15px cinza | `AssinaturaCobranca` (é o modelo); `--nu-tempo-ponto`, `--nu-tempo-halo` (`box-shadow: 0 0 0 4px var(--nu-tempo-halo)`) |
| Seguir (ativo, tese) | pílula de base: `branco` sobre o azul, `carvao` sobre o branco, `contorno` secundária; seguindo = azul claro com o ícone cheio | `NuFollowButton variante tamanho icon` (star · bookmark · sino) |
| Fecho da página | cartão branco, título de seção, apoio cinza, um botão azul e um link | `MercadoFecho` (setores, Tesouro), `NuCtaBanner` (fim do guia, o cartão inteiro é o link) |
| Alta, queda, atenção | texto `--nu-green-text`, `--nu-red-text`; âmbar `--nu-azul-aviso`; sobre o azul `--nu-azul-alta/queda` | tokens de sempre |

## 2. Tipografia (escala dos quadros)

| Papel | Tamanho | Peso | Entrelinha | Tracking | Token |
|---|---|---|---|---|---|
| Número do azul | 156 → 72 | 500 | 1 | −0,04em | `NuAzulNumero` |
| H1 do topo / quiz | 64 a 72 (38 no celular) | 500 | 1,02 | −0,04em | da tela |
| Título de oferta ("3 dias grátis") | 48 | 500 | 1 | −0,035em | |
| Título de seção (H2) | 30 (24 no celular) | 500 | 1,15 | −0,03em | `--nu-fs-secao`, `.nu-secao__titulo` |
| Dek de seção | 17 (15 no celular) | 500 cinza | 1,6 | | `--nu-fs-secao-dek` |
| Título de bloco (H3) | 20 | 600 | 1,3 | −0,01em | `--nu-fs-bloco`, `.nu-secao__h3` |
| Título de cartão | 16 a 17 | 600 | 1,3 | −0,01em | `--nu-fs-cartao` |
| Texto | 15 | 500 | 1,5 | | |
| Legenda, rótulo | 13 a 14 | 500/600 cinza | 1,45 | | |

Rótulo acima do título: 14px 600 em `--nu-blue-text` (`.nu-secao__rotulo`). Caixa alta espaçada só no eyebrow da marca (`NuEyebrow`), e pouco: o canvas quase não usa.

## 3. Respiro e coluna

- Coluna: `--nu-coluna` (1080px de conteúdo, 48 no computador, 20 no celular). **Toda seção usa `padding-inline: var(--nu-coluna)`**; nada de `max(clamp(22px, 5.5vw, 80px), calc((100% - 1240px) / 2))` (a régua antiga desalinha do azul em 31px).
- Entre seções: `--nu-respiro-secao` (112 no computador, 64 no celular). A primeira depois do cartão do topo: 96.
- Do título ao conteúdo: `--nu-respiro-titulo` (20). Título e dek: 8.
- Dentro do cartão: 24 a 32 dos lados; entre blocos do cartão, um `.nu-fio` com 24 em cima e embaixo.
- Grade de cartões: 12px de vão (16 no celular).

## 4. Botões

```vue
<NuBotaoSeta to="/assinar?quiz=1&de=topo">Começar os 3 dias grátis</NuBotaoSeta>           <!-- principal, 56px -->
<NuBotaoSeta tamanho="m" variante="carvao" @click="avisar">Avisar quando cruzar</NuBotaoSeta>
<NuBotaoSeta tamanho="p" variante="contorno" sem-seta @click="copiar">Copiar</NuBotaoSeta>
<NuBotaoSeta largo :loading="abrindo" :disabled="!pronto" type="submit">Continuar</NuBotaoSeta>
<!-- sem o componente (um <a> ou <button> local): as classes -->
<button class="nu-botao nu-botao--p nu-botao--contorno">Assinar</button>
<a class="nu-botao nu-botao--m" href="…">Abrir <svg class="nu-botao__seta" …/></a>
```

Props do `NuBotaoSeta` (as de sempre): `to`, `href`, `variante` (azul · carvao · creme · contorno), `tamanho` (g · m · p), `type`, `disabled`, `loading`, `largo`, e a nova `semSeta`. A classe `nbs` continua na raiz (`:deep(.nbs) { width: 100% }` segue valendo). Estados: hover escurece e a seta anda 3px; apertar afunda 2%; foco no anel de 3px; carregando troca a seta pelos três pontos; desabilitado é o creme apagado sem sombra.

**Um botão azul por tela.** O azul leva à assinatura ou ao passo principal da tela; o resto é carvão (ação forte), contorno (secundária) ou link.

## 5. Cartões e seções

```vue
<section class="nu-secao">
  <div class="nu-secao__cabeca">
    <div>
      <h2 class="nu-secao__titulo">O preço teto das ações mais buscadas</h2>
      <p class="nu-secao__dek">Método Bazin, 6% ao ano, com os proventos dos últimos 12 meses.</p>
    </div>
    <NuxtLink to="/ranking/…" class="nu-secao__mais">Ver as 48 ações ›</NuxtLink>
  </div>
  <div class="nu-cartao-b" style="overflow: hidden">
    <table class="nu-tabela">…<tr class="nu-tabela__marcada">…<td class="nu-tabela__num">…</table>
  </div>
</section>
```

- `CalcTableCard visiveis="12" :abertas="aberto"`: mostra as primeiras N linhas e esconde o resto (que continua no HTML); o botão de abrir é da página (`.nu-secao__mais` com `aria-expanded`).
- `CalcBand` e `CalcSplit` já saem assim: sem faixa de fundo, na régua da coluna, título de 30 à esquerda, 112 em cima, e os cartões "creme" do slot (`var(--nu-cream)`) em branco. `tone="cream"` continua aceito e sai igual.
- `CalcTableCard`, `CalcFormulaCard`, `NuFaqAccordion`, `tabela-mercado.css` (RankTable, TesouroTable) já são o cartão branco do canvas.
- FAQ dentro de um cartão seu: `<NuFaqAccordion … solto />` (só as linhas).
- Painel creme dentro do cartão branco: `.nu-painel` (ou `--nu-cream: var(--nu-painel)` no cartão, como a preço teto faz para os convites).

## 6. Campos

`.nu-campo` (pílula de 48, fio creme, 16px). Rótulo 14px 600 em cima, 8px de vão; o porquê em 13px cinza embaixo; erro em `--nu-red-text` com o ícone, e `aria-invalid="true"` no campo pinta o fio de vermelho. Os campos do login e do quiz agora são a mesma pílula de 48px (`.aqz__campo`, no desenho do `.nu-campo`).

- Código de 6 dígitos num campo só (as capturas da calculadora): `class="nu-campo nu-campo--codigo"` (números tabulares e espaçados; o placeholder fica normal). As seis casas separadas do login e do quiz continuam no `LoginCodigo` (outra peça: o número pousa em cada casa).
- O campo dentro de uma linha com botão: a classe local só dá o lugar (`flex: 1 1 200px; min-width: 0`); o desenho é do `.nu-campo`.

## 7. O que NÃO fazer

- Bolinha branca com a seta dentro do botão (saiu do `NuBotaoSeta`, do `NuCtaBanner`, do `CarteiraMcpBanner`; a lateral não tem nenhuma).
- Painel cobalto ou carvão como fecho de página: o fecho é o cartão branco com um botão azul (`MercadoFecho`, `NuCtaBanner`).
- Dois botões azuis na mesma tela, ou três convites do mesmo peso lado a lado: escolha o principal; os outros viram carvão, contorno ou link.
- Cartão creme dentro de cartão creme; cartão branco dentro de cartão branco (use `solto` ou `.nu-painel`).
- Faixa bege (`--nu-band`) de borda a borda como fundo de seção; seção com régua própria de 1240px.
- Título de seção maior que 30px, centrado, ou em 700/800. Dois títulos grandes empilhados (um título, um apoio em texto).
- Caixa alta espaçada em cabeçalho de tabela.
- Hex no componente: só `var(--nu-*)`.
- Texto que promete o que o código não faz (WhatsApp só onde o envio existe; o aviso de exemplo segue uma regra que o motor tem).

## 7b. Os topos azuis: quando usar cada um

Toda página pública abre no azul (o `NuAzul`, moldura-nova.md seção 3); o que muda é o que vem dentro. Os botões da linha de cima são sempre os mesmos por perfil: visitante "Entrar" + "Criar conta grátis" (quiz, `de=topo`); conta sem assinatura "Conectar meus bancos"; quem assina, nada.

| Topo | Peça | Quando | H1 |
|---|---|---|---|
| Número gigante | `RankAzul`, `AgendaAzul`, `DividendosTopo`, `TopoAzul` (ativo), `HomeAzul` | a página tem UM número que resume a tela (o DY do 1º, o pregão, a cotação) | o da página, pequeno; ou o número (`NuAzulNumero tag="h1"`) se a página decidir |
| Calculadora | `CalcPaginaAzul` (e a preço teto) | toda calculadora: o resultado da conta é o número gigante e o cartão da conta encaixa na borda | o da página, pequeno, no alto |
| Mercado curto | `MercadoAzul` | páginas de mercado sem número próprio: setores, segmentos, FIIs, gráficos, Tesouro (hub e guia do Reserva) | 44px 500 branco |
| Leitura | `LeituraTopo` | entradas de leitura (teses, guias, notícias, glossário, MCP) e as fichas de leitura por papel (`/imposto-de-renda/[ticker]`) | 64px, o display da marca |

Páginas de artigo (um guia, um verbete, uma tese, a metodologia, os textos legais) não têm azul: abrem no creme com o H1 do artigo.

Depois do azul, o primeiro bloco tem respiro (48 a 72px, ou o `--nu-respiro-secao` das seções). A página que usa um topo azul declara `definePageMeta({ azul: true })`.

## 7c. A conversa: caixa encaixada só no Início e na Carteira, lançador no canto no resto (08/12/2026)

A caixa de conversa em linha saiu de todas as páginas (rankings, agenda e dividendos, ativo, preço teto e calculadoras, quanto rende, Tesouro, teses, guias) e a conversa de reserva saiu da moldura. No Início e na Carteira a `NuConversa encaixada` continua no azul; no resto a conversa é o lançador do canto (`ChatCanto`): a pílula branca "Pergunte à Aportou" (bolinha no celular) que cresce até o painel, cede o canto à janelinha do ativo e transforma a janelinha no painel no "Perguntar sobre X". Não escreva caixa de conversa nem título "Ficou com dúvida? Pergunte." numa página: registre o que ela oferece com `useChatDaPagina` (moldura-nova.md, seção 4, tem a regra, as medidas e a coreografia). Botão preso no pé da página leva `data-preso-no-pe` (o lançador sobe acima dele).

## 8. Movimento

O de sempre (`--nu-ease-saida`, `--nu-dur-media`): hover em 280ms, apertar em 160ms. Entradas do azul e da conversa com as classes `.nu-t4-*` e `.nu-cv-*` (moldura-nova.md). O lançador, o painel e a janelinha do ativo são uma família só: crescem do canto inferior direito, só com `transform` e `opacity` (moldura-nova.md, seção 4). Nada anda com `prefers-reduced-motion` (no máximo um fade curto).

## 9. Arquivos de base (só o agente de base edita)

- `app/assets/css/tokens.css` (o bloco "A identidade nova") e `app/assets/css/base.css` (o bloco "A identidade nova": `.nu-botao`, `.nu-link-sublinhado`, `.nu-cartao-b`, `.nu-painel`, `.nu-fio`, `.nu-secao*`, `.nu-tabela`, `.nu-campo`, `.nu-pilula`)
- `app/components/nu/`: `NuBotaoSeta`, `NuLinkSeta`, `NuPillButton`, `NuSelo`, `NuSkeleton`, `NuMais`, `NuAcordeao`, `NuFaqAccordion`, `NuSectionHeading`, `NuCtaBanner`, `NuNewsletterForm`, `NuVejaTambem`, `NuEyebrow`, `NuFollowButton`
- os topos azuis: `app/components/leitura/LeituraTopo.vue`, `app/components/ranking/MercadoAzul.vue`, `app/components/calc/CalcPaginaAzul.vue`; o fecho `app/components/ranking/MercadoFecho.vue`
- `app/components/calc/`: `CalcBand`, `CalcSplit`, `CalcTableCard`, `CalcFormulaCard`, `CalcMetaStrip`, `CalcPerguntas`
- `app/components/ranking/tabela-mercado.css`
- `app/components/cta/CtaConectarCarteira.vue`
- `app/components/assinatura/AssinaturaBotao.vue`, `AssinaturaCobranca.vue`

## 10. Como pedir uma mudança de base

Resolva no seu componente (uma classe local que use os tokens) e escreva no relatório: a peça, o que falta, a tela e a foto. O agente de base junta os pedidos.
