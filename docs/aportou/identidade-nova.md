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

- `app/assets/css/tokens.css` (os blocos "A identidade nova" e "A segunda passada") e `app/assets/css/base.css` (os blocos "A identidade nova" e "A segunda passada": `.nu-botao`, `.nu-link-sublinhado`, `.nu-cartao-b*`, `.nu-painel`, `.nu-fio`, `.nu-secao*`, `.nu-tabela*`, `.nu-tabela-rola`, `.nu-grade*`, `.nu-pares`, `.nu-grade-cartoes`, `.nu-campo*`, `.nu-check`, `.nu-slider`, `.nu-pilula*`, `.nu-prosa`, `.nu-codigo`, `.nu-kbd`, `.nu-icone`)
- `app/components/nu/`: `NuBotaoSeta`, `NuLinkSeta`, `NuPillButton`, `NuSelo`, `NuSkeleton`, `NuMais`, `NuAcordeao`, `NuFaqAccordion`, `NuSecaoFaq`, `NuSectionHeading`, `NuCtaBanner`, `NuNewsletterForm`, `NuVejaTambem`, `NuEyebrow`, `NuFollowButton`, `NuToggle`, `NuTrilho`, `NuSegmentado`, `NuFiltro`, `NuTabelaCartao`, `NuPeMeta`, `NuCartaoLink`, `NuLinhaLink`, `NuMigalha`, `NuArtigoTopo`, `NuPassos`, `NuCodigo`, `NuFolha`, `NuBarra`, `NuLegenda`, `NuTicker`, `NuFaixaMarca`, `NuPerformanceChart`, `NuFooter`, `NuFooterAportou`, `rodape/`
- os topos azuis: `app/components/leitura/LeituraTopo.vue`, `app/components/ranking/MercadoAzul.vue`, `app/components/calc/CalcPaginaAzul.vue` (e o bloco global `.cpa-*`); o fecho `app/components/ranking/MercadoFecho.vue`
- `app/components/calc/`: `CalcBand`, `CalcSplit`, `CalcTableCard` (alias do `NuTabelaCartao`), `CalcFormulaCard`, `CalcMetaStrip` (desenha o `NuPeMeta`), `CalcPerguntas`
- `app/components/ranking/tabela-mercado.css`
- `app/components/cta/CtaConectarCarteira.vue`
- `app/components/assinatura/AssinaturaCobranca.vue` (o `AssinaturaBotao.vue` foi apagado em 08/12: ninguém usava)
- `app/components/consent/**`, `app/layouts/default.vue`, `app/utils/rodape.ts`, `app/utils/data-do-pe.ts`, `app/types/moldura.d.ts`

## 10. Como pedir uma mudança de base

Resolva no seu componente (uma classe local que use os tokens) e escreva no relatório: a peça, o que falta, a tela e a foto. O agente de base junta os pedidos.

## 11. Segunda passada (08/12/2026): uma língua só

Os cinco auditores (calculadoras, ativo, mercado, leitura, início e telas logadas) pediram ~70 peças; elas viraram as poucas abaixo. Tudo está exposto, com os estados, em `/dev/pecas` (só no dev). Compatibilidade: as props e classes antigas seguem aceitas; onde o desenho mudou sozinho, está dito.

### 11.1 Mudou sozinho (sem a página trocar nada)

| Peça | O que mudou |
|---|---|
| `NuSelo` | é a pílula da `.nu-pilula`: m 26px/13px, p 22px/12px, raio pílula, sem letra espaçada (nem no `carvao`). Mesmas props (`tom`, `tamanho`, `ponto`, `sobre`, `corrido`, `como`) |
| `CalcTableCard` | é o `NuTabelaCartao` com os nomes antigos. Número à direita por padrão (`alinharNumeros` não precisa mais); `accentCol` virou coluna forte em **tinta 600** (o azul saiu); a nota vai no pé do cartão; no celular é linha de lista (11.2b): `columns` aceita `{ rotulo, celular }`, `matriz` para a projeção ano a ano |
| `CalcMetaStrip` | desenha o `NuPeMeta`: fio + legenda + "Atualizado em dd/mm/aaaa". `label` e `chips` são aceitos e **não desenham nada**; `updated` ("30 de abril de 2026") vira 30/04/2026. Novas: `atualizado`, `voltar`, `voltarRotulo`, slot (a fonte) |
| `CalcPerguntas` | o "Perguntar à IA" saiu; o corte segue `visiveis` (era fixo em 7) |
| `CalcPaginaAzul` | `.cpa-corpo` com 72 no fim (não encosta mais no rodapé); 1ª seção a 96; cartão da conta com a sombra do token e raio 24 / respiro 20 no celular; gráfico no `.nu-painel`; fios `--nu-cartao-fio`; hover das fichas pelo token; `.cpa-cartoes` com 2 ou 4 itens vira 2 colunas |
| `NuTrilho` (= `NuSegmentado`) | o C5: trilho `--nu-lateral` com fio `--nu-painel-fio`, a escolhida BRANCA com `--nu-cartao-sombra` e letra carvão; m 36px/14px, p 32px/13,5px (toque de 44 garantido); no `largo` a opção nunca corta o rótulo (o trilho rola). `tom="escuro"` igual |
| `NuFollowButton` | o ícone é sempre o sino (a prop `icon` só decide o texto padrão) |
| `NuEyebrow`, `.nu-eyebrow` | sem caixa alta: 14px 600 em sentença, com o corte |
| `NuSectionHeading eyebrow` | sai como `.nu-secao__rotulo` (14/600 azul, sem bandeirinha) |
| `NuFaixaMarca`, `NuPerformanceChart` | rótulos sem caixa alta; raio do balão 16 |
| `NuToggle` | o interruptor único (não existe `NuInterruptor`): só token, anel de foco |
| `MercadoFecho` | respiro 32 (era 40) |
| `CtaConectarCarteira` | cartão branco de raio 24 com a sombra do token (era a caixa creme) |
| `tabela-mercado.css` | converge para a `.nu-tabela`: cabeçalho `--nu-tabela-cabeca`, linhas de 56 exatas, célula 15px tinta, `#` à direita, hover `--nu-row-hover`, sem letra espaçada no celular |
| `NuFooterAportou` | títulos de coluna 14px 600 sem caixa alta; 4 colunas fixas (2 no celular); a coluna "Legal" foi para a linha do pé (mesmos links, mesma ordem, + "Preferências de cookies"); newsletter: cartão raio 24, título 30, rótulo "Toda sexta" sem caixa alta, campo escuro com o botão BRANCO |
| `NuNewsletterForm` | prop `sobre` (`escuro` padrão: botão branco; `azul`: o de antes) |
| `ConsentBanner`, `ConsentPreferencias` | na régua da coluna (`--nu-coluna`), fundo `--nu-page`, fio `--nu-cartao-fio`; a bandeirinha saiu |
| Layout | rodapé por página (11.10) |

### 11.2 Tabela: `NuTabelaCartao` + `.nu-tabela`

Um cartão de tabela no site. Dois modos:

```vue
<!-- dados: a peça monta a tabela -->
<NuTabelaCartao titulo="Os últimos 12 meses" apoio="Proventos por ação." :colunas="['Data com', 'Tipo', 'Valor']"
  :linhas="linhas" :rodape="['Total', '', 'R$ 4,12']" :visiveis="12" :forte="2" nota="Fonte: B3." />

<!-- a sua tabela (linha clicável, ativo com logo, variação) -->
<NuTabelaCartao :visiveis="10" :total="itens.length" v-model:aberta="aberta" rotulo-mais="Ver as 50 ações">
  <template #topo>pergunta · <NuFiltro … /></template>
  <template #default="{ escondida }">
    <table class="nu-tabela nu-tabela--presa">
      <thead><tr><th scope="col" class="nu-tabela__pos">#</th><th scope="col">Ativo</th><th scope="col" class="nu-tabela__num">DY</th><th scope="col" class="nu-tabela__num">Dia</th></tr></thead>
      <tbody>
        <tr v-for="(l, i) in itens" v-show="!escondida(i)" :key="l.t" class="nu-tabela__clicavel">
          <td class="nu-tabela__pos">{{ i + 1 }}</td>
          <th scope="row"><NuxtLink :to="`/asset/${l.t}`" class="nu-tabela__ativo nu-tabela__esticado"><NuAssetLogo … :size="32" /><span class="nu-tabela__ativo-texto"><span class="nu-tabela__ativo-nome">{{ l.nome }}</span><span class="nu-tabela__ativo-codigo">{{ l.t }}</span></span></NuxtLink></th>
          <td class="nu-tabela__num nu-tabela__principal">{{ l.dy }}<span class="nu-tabela__sub">pago em 20/11</span></td>
          <td class="nu-tabela__num nu-tabela__var--alta">+1,39%</td>
        </tr>
      </tbody>
    </table>
  </template>
  <template #pe>Ações. Atualizado depois de cada pregão.</template>
</NuTabelaCartao>
```

Props: `titulo`, `apoio`, `tituloTag` (h2 · **h3** · h4 · p), `nota`, `colunas` (texto ou `{ rotulo, num?, forte?, celular?, rotuloCel? }`, ver 11.2b), `linhas`, `rodape`, `numeros` (`'auto'` padrão: coluna em que toda célula começa com número ou R$ vai à direita; `true`; `false`), `forte` (índice, tinta 600), `destaque` (índice, fundo azul claro), `visiveis`, `total` (modo 2), `aberta` (v-model), `mais` (o botão "Ver os N", padrão sim), `rotuloMais`, `rotuloMenos`, `densa` (48), `presa` (padrão sim; só entre 641 e 760), `matriz` (11.2b), `solto` (sem cartão: dentro de sanfona), `carregando` (esqueleto 44/56 ou 48), `linhasEsqueleto`, `colunasEsqueleto`, `ocupada` (troca de filtro: esmaece, aria-busy), `cartoesNoCelular` (o `cards-mobile` de antes; até 640, para tabela de texto), `rotuloTabela`, `contexto` (o chip do chat por linha, modo 1). Slots: `topo`, `acao` (à direita do título), default (`{ escondida }`), `pe`. **As linhas escondidas continuam no HTML** (`v-show`).

Classes (`base.css`), além das de antes (`__num`, `__fraco`, `__marcada`, `caption`):
`.nu-tabela__pos` (#, 13 cinza, à direita, 44px) · `.nu-tabela__ativo` + `__ativo-texto`, `__ativo-nome`, `__ativo-codigo` · `.nu-tabela__principal` (16/600) · `.nu-tabela__sub` (2ª linha 13 cinza) · `.nu-tabela__var--alta|--queda|--zero` (**variação é texto colorido, nunca selo cheio**) · `.nu-tabela__links` · `.nu-tabela__destaque` · `.nu-tabela__tom--alta-1|2|3`, `--queda-1|2|3`, `--zero`, `--atencao` (calor) · `tr.nu-tabela__clicavel` + `.nu-tabela__esticado` (o link da linha cobre a linha) · `tr.nu-tabela__grupo` (o dia da agenda, 40px creme) · `tfoot` / `tr.nu-tabela__total` (soma em 600) · `.nu-tabela__barra > i` (110×4) · `.nu-tabela--densa` (48) · `.nu-tabela--rente` (sem respiro das pontas) · `.nu-tabela--p` (densa + rente: chat, avisos) · `.nu-tabela--chave-valor` (rótulo `th scope=row` cinza, valor à direita) · `.nu-tabela--presa` ou `.nu-tabela__presa` (1ª coluna presa entre 641 e 760; no celular só na matriz) · `.nu-tabela--matriz` · `.nu-tabela__so-desk` · `.nu-tabela__so-cel` · `.nu-tabela__elastica` · `.nu-tabela__quebra` (11.2b) · `.nu-tabela-rola` (invólucro que rola com sombra de borda; ponha `tabindex="0" role="region" aria-label`).

Sem `<table>` (linhas que são botão, a `K1Tabela`): `.nu-grade` com `--nu-grade-colunas`, `.nu-grade__cabeca`, `__grupo`, `__linha` (button; `--marcada` ou `aria-current="true"` = creme + 3px cobalto), `__num`; use `role="table"/"row"/"cell"`.
Pares rótulo/valor (a ficha, os Números da PETR4, o `dl` do Tesouro): `<dl class="nu-pares">` com `<div><dt/><dd/></div>`; `--compacta` (40), `--2` (duas colunas), `.nu-pares__total`.
`MercadoEsqueleto`: use `<NuTabelaCartao carregando :linhas-esqueleto="10" :colunas-esqueleto="5" />`.

### 11.2b A tabela no celular (≤ 640): linha de lista, não planilha

No celular uma tabela é uma **lista do iPhone**: à esquerda quem é (o ativo: nome em cima, código embaixo, com reticências; ou o rótulo da linha: a data, o título do Tesouro em até duas linhas); **à direita, sempre inteira, a métrica principal**, e embaixo dela, em cinza 13px, uma segunda informação (variação, preço, data do pregão, "pago em 21 dez 2026"). **Nada rola de lado.** O cabeçalho mostra só os rótulos das colunas que ficaram; o conteúdo fica a 16 da borda do cartão. Medido em 390 com playwright em todas as rotas de tabela: `scrollWidth = clientWidth` e folga ≥ 16 à direita (a tabela de medidas está no relatório de 08/12).

Como marcar (o dado continua no HTML do servidor; esconder é CSS):

| Papel da coluna | Na sua `<table>` (modo 2) | No `NuTabelaCartao` com dados (modo 1) / `CalcTableCard` |
|---|---|---|
| **o rótulo da linha** (encolhe, reticências) | `<th scope="row">` (é a elástica sozinho); se a 1ª coluna é `td`, `.nu-tabela__elastica` | a 1ª coluna |
| **a métrica principal** (à direita, inteira) | `td.nu-tabela__num.nu-tabela__principal` | a coluna que fica |
| **a segunda linha** (dobra) | na célula de cima: `<span class="nu-tabela__sub nu-tabela__so-cel">…</span>`; a coluna de origem leva `.nu-tabela__so-desk` (no `th` e no `td`) | `{ rotulo, celular: n, rotuloCel: 'pago em' }`: o valor desce para a 2ª linha da coluna `n` |
| **só no computador** | `.nu-tabela__so-desk` no `th` e no `td` | `{ rotulo, celular: 'some' }` |
| número que pode quebrar | `.nu-tabela__quebra` | (não) |
| ação no fim (o sino da agenda) | fica, coluna estreita com 16 de respiro | (não) |

Regra prática: uma métrica à direita, no máximo uma segunda linha de cada lado; o resto vai para `so-desk`. Links de linha ("Dividendos · Ativo") saem no celular: o link do ativo cobre a linha.

**Quando rolar (`matriz`)**: só quando a tabela é uma matriz em que todas as colunas importam e nenhuma dá para dobrar: a projeção ano a ano (juros compostos, "R$ 500 por mês"), o cenário × prazo do quanto rende, o mapa de calor do benchmark. Marque `matriz` no `NuTabelaCartao` (ou `CalcTableCard`) **e** `.nu-tabela--matriz` na sua `<table>`: no celular ela rola dentro do cartão com a 1ª coluna presa e um véu branco na borda direita (some quando a rolagem chega ao fim). Dimensione as colunas para o estado inicial mostrar colunas inteiras.
**Tabela de texto** (metodologia, juros simples × compostos): `cartoesNoCelular`, um cartão por linha com o rótulo acima do valor.
**Comparativo de marcas** (o MCP: pergunta × 4 respostas): no celular cada linha vira um bloco, a pergunta em cima e as respostas numa fileira de 4 com o rótulo de cada uma (`data-rotulo` + `td::before`), a coluna destaque no azul claro; nada rola (`pages/mcp.vue`).

Não faça: rolagem lateral em ranking, agenda, lista de dividendos, FIIs, JCP, setores, Tesouro, preço teto, movimentações (todas são lista); `min-width` local em tabela de lista (a base zera com `!important` no celular); `position: sticky` local na 1ª coluna (era o "ativo preso" de antes: a base só prende na matriz); negrito na data: o `th scope="row"` é 500 (600 só no nome de ativo e na soma).

### 11.3 Pé de conteúdo: `NuPeMeta`

O único pé e a única nota de fonte/aviso do site (o pedido `NuFonte`/`NuRodapeFonte`). Fio `--nu-cream-line`, 24 até o texto, 13,5px cinza; a fonte à esquerda (até 720), "Atualizado em dd/mm/aaaa" à direita, alinhados pela base; no celular empilha.

```vue
<NuPeMeta :atualizado="lastUpdated" voltar="/calculadora/quanto-investir" voltar-rotulo="Calculadora de aporte mensal">
  Cálculos baseados na regra dos 4%. Fontes: <a href="…">Banco Central</a>.
</NuPeMeta>
<NuPeMeta :fontes="['Cotação: B3, pregão de 07/12/2026.', 'Proventos: avisos da B3.']" aviso fim regua />
<NuPeMeta quieto>Ações. Atualizado depois de cada pregão.</NuPeMeta>
```

Props: `atualizado` (Date, ISO, "30/04/2026" ou "30 de abril de 2026"), `prefixo` ("Atualizado em"; "Preços do pregão de"), `fontes` (uma por linha), `aviso` (true = "Conteúdo educativo. Não é recomendação de compra ou venda." numa linha própria; ou o seu texto), `voltar` + `voltarRotulo`, `links` (`{ rotulo, to }[]`, sublinhados), `quieto` (sem fio, sem margem), `regua` (põe `padding-inline: var(--nu-coluna)`), `fim` (72 até o rodapé escuro), `como` (div; `footer`). Margem de cima 48 (a sua classe vence). Nas calculadoras, a metodologia (o `ap__eeat`, o `.cpa-nota`) desce para o slot do pé.

### 11.4 Cartão que é link: `NuCartaoLink`, `.nu-cartao-b--link`, `.nu-grade-cartoes`

```vue
<ul class="nu-grade-cartoes">
  <li v-for="c in outras" :key="c.to"><NuCartaoLink :to="c.to" :titulo="c.titulo" :texto="c.texto" tag="h3" /></li>
</ul>
```

`NuCartaoLink`: `to`/`href`, `titulo`, `texto` (ou `sub`), `tag` (**span** padrão; passe `h3` onde já era H3), `tamanho` (`m` padrão: raio 16, 20×22, título 17; `p`: 16×18, título 15), `acao` ("Abrir" azul com a seta no pé; sem ela, o chevron à direita), `externo`. Slots `icone`, default. Hover sobe 2px com `--nu-cartao-sombra-hover`, seta anda 3px, foco no anel.
`.nu-grade-cartoes`: as colunas seguem o número de itens (1, 2, 3 numa linha; 4 em 2×2; 5–6 em 3; 7–8 em 4; 9+ em 3); 2 colunas abaixo de 1024, 1 abaixo de 640 (também o `--2`; o corte de 640 perdia para o de 1024 por especificidade até 08/12); vão 12 (16 no celular); `margin: 0` (o vão vem do `.nu-secao__cabeca`). `--2` força 2; `--p` = quantos couberem (240 mín., para cenários).
À mão: `.nu-cartao-b .nu-cartao-b--link` (+ `.nu-cartao-b__seta` no svg de 18px).

### 11.5 Veja também: `NuVejaTambem` + `NuLinhaLink`

```vue
<NuVejaTambem forma="grade" titulo="Outros rankings" nivel="h2" :itens="[{ titulo, texto, to }]" />
<NuVejaTambem forma="linha" :itens="[{ titulo: 'Juros compostos', to: '/calculadora/juros-compostos' }]" />
<NuVejaTambem forma="lista" :links="veja" :visiveis="6" :colunas="2" />
<NuVejaTambem :links="veja" />   <!-- sem forma e com links: a lista de antes (AtivoVejaTambem), igual -->
```

Props: `itens` (`{ titulo, texto?, to, icone? }`), `links` (formato antigo), `forma` (grade · linha · lista), `titulo` ("Veja também"), `nivel` (**p** padrão; `h2`/`h3` onde o título é de SEO), `dek`, `visiveis` e `colunas` (lista; com `nivel="h2"` o título sai no tamanho de seção, `.nu-secao__titulo` 30/24, como na grade), `tag` (do título de cada cartão na grade), `regua` (padrão sim: margem da coluna e respiro de bloco; `false` dentro de uma seção que já tem a régua; o `.cpa-corpo` já anula a margem).
`NuLinhaLink`: `to`, `rotulo`, `apoio`, `icone` (calc · cal · sobe · barras · papel; traço de 16px sem quadradinho), `auto` (escolhe pelo destino), slot `icone` (logo). 52px, fio em cima; empilhe num `<ul>`.

### 11.6 Seletores: `NuSegmentado` (= `NuTrilho`) e `NuFiltro`

- **Segmentado** para modo, período, aba e valores prontos de calculadora: `<NuSegmentado v-model="modo" :opcoes="[{ valor, rotulo, contagem? }]" rotulo="Ver por" tamanho="m|p" />` (API do `NuTrilho`: `tom`, `largo`, `papel="tablist"`, `idBase`, `ocupado`). Rola de lado quando não cabe.
- **Filtro** para filtrar uma lista (Todos · Ações · FIIs), atalhos (papéis populares, "E se…", atalhos do slider) e a fileira de rankings: `<NuFiltro v-model="f" :opcoes="[{ valor, rotulo, contagem?, to?, desabilitada? }]" rotulo="Tipo" />`; `como="link"` (com `to`; a atual leva `aria-current="page"`); sem `v-model` (`modelValue` null) nenhuma acende (atalhos) e o evento `escolher` avisa; `rola` (padrão: no celular rola e sangra até a borda); slot `fim`. À mão: `.nu-pilula.nu-pilula--contorno` (32px; `aria-pressed="true"`, `aria-current="page"` ou `--ativa` = carvão).

### 11.7 Sanfona e FAQ

- `NuAcordeao`: novas `nivel` (h2 · h3 · h4 · p, o mesmo que `como`), `sub` (ou slot `sub`: a linha cinza de 14px), `cartao` (o item num cartão branco, raio 24, 4×28). O "+" é sempre o `NuMais` (creme, 32).
- `NuFaqAccordion`: novas `visiveis` + `abertas` (as outras perguntas ficam no HTML, escondidas), `nivelPergunta` (div · h3 · h4). Link dentro da resposta: `{ q, a, link: { texto, to } }` (o trecho `link.texto` de `a` vira link; o FAQPage leva o texto igual). Pergunta sempre 18/600: **não repinte por `:deep`**.
- `NuSecaoFaq` (a seção de perguntas do site; troca os cinco formatos):
  ```vue
  <NuSecaoFaq titulo="Perguntas frequentes" dek="…" :itens="faq" :visiveis="7" lado />
  ```
  Props: `titulo` (ou slot), `tag` (h2 · h3), `dek` (ou slot), `rotulo`, `itens`, `visiveis` ("Ver as N perguntas" com `aria-expanded`), `lado` (título à esquerda 320px no computador, como as calculadoras), `schema`, `regua`, `primeira` (96 em cima), `nivelPergunta`. **Sem botão de conversa** em nenhuma peça (as perguntas prontas vão em `useChatDaPagina`).

### 11.8 Fechos

- `MercadoFecho` (o fecho de toda página: mercado, tese, MCP, como funciona): novas `rotulo` (`eyebrow` segue), `link` (`secondary` segue), `aviso` (13px cinza), `variante` do botão (`azul` · `carvao` quando a tela já tem o seu azul), slot `lado` (logos). Respiro 32. Desde 08/12: a chamada pode ser uma ação, `{ label, acao: () => … }` (botão, não destino: a simulação usa para "Gerar resumo" e "Gerar PDF"), `tituloTag` (h2 · h3 · p, quando a frase não é título de SEO) e `respiro="bloco"` (72 em cima, nada embaixo, nas telas de dados).
  ```vue
  <MercadoFecho rotulo="Teses" :primary="{ label: 'Ver as teses', to: '/teses' }" :link="{ label: 'Como estudamos', to: '/metodologia' }" aviso="Tese é estudo, não recomendação.">
    <template #title>…</template><template #subtitle>…</template>
  </MercadoFecho>
  ```
- `NuCtaBanner variante="quieta"`: sem a pílula azul; "Abrir" em azul de texto com a seta (o cartão inteiro segue sendo o link).
- `CtaConectarCarteira`: já é o cartão branco; API igual.

### 11.9 Campos

`.nu-campo` (48) · `.nu-campo--p` (40, alinha com `.nu-botao--p`) · `.nu-campo--area` (raio 20, 140 de altura) · `.nu-campo--select` (no `<select>`: o chevron da base) · `[readonly]` / `.nu-campo--leitura` (painel creme, sem hover) · `:disabled` · moeda: `<label class="nu-campo-moeda"><span class="nu-campo-moeda__prefixo">R$</span><input class="nu-campo" …></label>` · `.nu-check` (checkbox 22, marcado cobalto) · interruptor: `NuToggle` · `<input type="range" class="nu-slider" :style="{ '--nu-slider-p': pct + '%' }">` (o preenchido em cobalto até o valor; no Firefox vem sozinho).

### 11.10 Rodapé por página

`definePageMeta({ rodape: 'enxuto' })` (só a linha legal sobre o creme: ©, CNPJ, Privacidade, Cookies, Termos, Preferências de cookies) ou `rodape: false`. Sem declarar, vale a rota (`utils/rodape.ts`, `rodapeDaPagina`): `/conversa` e `/assinar` (que tem o pé próprio) sem rodapé; `/carteira`, `/conta`, `/avisos`, `/simulacao`, `/dev/carteira-k1` enxuto; o resto completo. `<NuFooter variante="enxuto" />` também existe solto.

### 11.11 Leitura

- `.nu-prosa`: a coluna de artigo (720, `--nu-fs-prosa` 17/1,65 `--nu-gray-3`); `h2` na escala da seção (56 em cima), `h3` 20/600, listas com marcador cinza, links com o sublinhado `--nu-blue-soft`, `code`, `hr`, figura/cartão filho a 28. **Não muda o texto nem o nível dos títulos**: só a forma.
- `NuMigalha`: `:itens="[{ rotulo, to? }]"` (ou `:crumbs` no formato `{ name, path }`), `sobre="creme|azul"`; chevron 14px; o último é a página (`aria-current`). Serve no `#linha-topo` do `NuAzul` (o pedido `NuAzulTrilha`). O `NuTrilha` de antes continua existindo (CalcPaginaAzul, preço teto); página nova usa a `NuMigalha`.
- `NuArtigoTopo`: `migalha`, `titulo` (o `h1`, em `--nu-fs-artigo`), `dek`, `meta` ("Atualizado em… · 13 min de leitura"), `regua`; slots `titulo`, `dek`, `autor`, `lado`. Fecha com o `.nu-fio` na régua.
- `NuPassos`: `:passos="[{ titulo?, texto? }]"`, `ativo` (índice cobalto com halo), `direcao` (vertical · horizontal), `tag` (span · h3 · h4), `html` (texto com `<strong>`), slot `passo`. Desenho da `AssinaturaCobranca`, ponto de 28 com o número. Substitui o `NuStepsTimeline`.
- `NuCodigo`: `linhas`, `rotulo`, `copiar` ("Copiar" → "Copiado"), `texto`. Uma linha que rola, nunca quebra o host. No texto: `.nu-codigo`.
- `.nu-kbd` (tecla 22px), `.nu-kbd--sobre-azul`.
- Tokens: `--nu-fs-artigo` (34 a 52), `--nu-fs-prosa` (17), `--nu-prosa-w` (720), `--nu-fs-legenda` (13,5).

### 11.12 Outras peças

- `NuFolha` (casca de modal): `v-model:aberta`, `titulo` (h2 30px; ou slot), `apoio`, `largura` (640), `fecharNoVeu`; slots default e `pe`. Foco preso, Esc, rola por dentro; no celular é a folha do pé. Só no cliente (Teleport).
- `NuBarra`: `valor`, `maximo`, `tom` (carvao 55% · azul · ambar · verde), `altura` (6), `largura`, `fatias` (`{ valor, cor, rotulo }`, a barra segmentada), `rotulo` (role="img").
- `NuLegenda`: `:itens="[{ rotulo, cor, valor?, traco?: 'cheio'|'tracejado'|'pontilhado' }]"`, `sobre`.
- `NuTicker`: `codigo`, `to`, `tom` (carvao · neutro · alta ▲ · queda ▼), `tamanho` (m 24 · p 20). O "+5" é `tom="neutro"`.
- `NuBotaoSeta`: slot `icone` (18px antes do rótulo; use com `sem-seta`).
- `.nu-icone` (40px, raio 8; `--azul`, `--verde`), `.nu-secao__rotulo--cinza`, `.nu-secao__mais--p` (14px), `.nu-pilula--carvao`.
- Tokens novos: `--nu-cartao-sombra-hover`, `--nu-azul-sombra-logo`, `--nu-kbd-sobre-azul`, `--nu-tabela-sombra-borda`, a escala do calor `--nu-escala-alta-1/2/3`, `--nu-escala-queda-1/2/3`, `--nu-escala-zero` (a letra carvão lê em todos). Em 08/12 a escala desceu um degrau (o passo 1 sumia sobre o creme do benchmark): alta `#D4EDDB · #B5DFC1 · #91CFA3`, queda `#F8E2DD · #F2C9C1 · #EAADA1`.

### 11.13 Respiro vertical (a regra)

| Onde | Token | Computador / celular |
|---|---|---|
| do topo (azul ou artigo) à 1ª seção | `--nu-respiro-topo` (`.nu-secao--primeira`) | 96 / 56 |
| entre seções de leitura, calculadora, institucional | `--nu-respiro-secao` (`.nu-secao`) | 112 / 64 |
| entre blocos de páginas de dados (mercado, ativo, carteira) | `--nu-respiro-bloco` (`.nu-secao--bloco`) | 72 / 48 |
| do último bloco ao rodapé escuro | `--nu-respiro-pe` (`.nu-fim-do-corpo`, `NuPeMeta fim`) | 72 / 56 |
| título → conteúdo | `--nu-respiro-titulo` | 20 |

### 11.14 O que não entrou (e o que fazer)

- **Selo cheio de variação** em tabela: não. Texto colorido (`.nu-tabela__var--*`).
- **`NuFaqAccordion icone="seta"`**: recusado; um "+" só.
- **Linha empilhada de duas fileiras no celular** (`empilha`): recusado como peça própria. Desde 08/12 a linha de lista (11.2b) faz o papel: a 2ª linha de cada lado é o `.nu-tabela__sub`; a rolagem com a 1ª coluna presa ficou só para a matriz.
- **`NuBarrasAno`**, **`NuNumerosLinha`**, **`NuAutor`**, **`NuStatCard`/`NuTickerChip`** e o resto das peças que só uma área usa: faça local, com os tokens (ou refaça a peça de `nu/` que só a sua área usa, fora da seção 9).
- **Props no `NuAzul` para o `K1Azul`**: falta a lista; mande-a no relatório.
- **Topo azul do título do Tesouro**: monte com `NuAzul` + `NuAzulNumero` + `NuMigalha sobre="azul"` (como o `TopoAzul`); não há variante nova.
