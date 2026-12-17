# Revisão B2C da Aportou

Use a tela em execução como ponto de partida. Os exemplos abaixo mostram como tomar decisões. A escolha depende da pergunta, dos dados disponíveis e do que a pessoa consegue fazer naquela tela.

## Como enxugar sem perder informação

Antes de redesenhar, tente explicar a tela para alguém que acabou de fazer o primeiro investimento. Em que trecho você precisa explicar uma sigla, fazer uma conta ou dizer “clique aqui para descobrir”? Comece por esse obstáculo.

### Dar a cada informação um lugar

Observe o conjunto antes de diminuir fontes, comprimir espaços ou esconder conteúdo. Para cada corte, localize onde a pessoa continuará encontrando a resposta ou realizando a ação. Se uma informação parece repetida, confira se as duas ocorrências têm o mesmo significado.

| Quando a pessoa precisa… | Experimente | Exemplo |
| --- | --- | --- |
| Ler o mesmo contexto em cada linha | Deixar a referência visível para o conjunto | Unidade e período no cabeçalho da lista de ativos |
| Guardar dois números para compará-los | Mostrar a diferença na mesma escala | Uma barra para “Na compra” e “Hoje”, com os dois valores legíveis |
| Percorrer um bloco para achar uma resposta curta | Integrar a resposta a uma peça existente | Nota da carteira em um anel junto do patrimônio |
| Ir a outra seção para entender um resultado | Aproximar causa e efeito | Maiores impactos do pregão junto da variação no Início |
| Configurar tudo antes de obter valor | Começar pela escolha que muda a resposta | Selecionar a ação para ver o preço teto e editar as premissas depois |

**Quando juntar ações?** Em Resultado, três botões competiam para abrir a mesma consulta. Uma ação geral basta quando o resumo já responde à pergunta. Tocar em um mês continua levando diretamente aos pagamentos daquele mês.

**Quando manter atalhos?** Geral, Regiões e Riscos também compartilham uma janela. Aqui os atalhos ensinam que dá para filtrar por país ou risco. Cada um mostra contexto e abre a escolha correspondente. Escondê-los em “Filtrar” aumentaria o esforço de descoberta.

A diferença está no que a pessoa sabe **antes** de tocar. Use esse critério também para decidir se um detalhe cabe numa legenda, numa linha selecionável ou numa janela. Evite empilhar expansões para obter a primeira resposta.

### Escolher o que o gráfico explica

Pergunte o que deve ser percebido de imediato. Comprimento ajuda a comparar grandezas, direção e sinal mostram mudança, uma marca na régua situa o resultado em relação à meta. Identifique o total de uma proporção. Só desenhe uma trajetória quando existir uma série. Se dois números alinhados forem mais claros, fique com eles.

Dê uma leitura inicial completa, com valor e rótulo legíveis mesmo sem distinguir as cores. Ao explorar, mantenha data, seleção e valor exato sincronizados. Suavize o movimento dos dígitos sem apagar o número nem inventar valores entre amostras. Confira o que acontece ao inverter a direção rapidamente, sair do gráfico ou usar toque, teclado e movimento reduzido.

### Preservar o significado

- **O que entra na conta?** Depósitos e retiradas também mudam o patrimônio. A comparação de rentabilidade com um índice usa o mesmo intervalo e desconta o efeito de aportes e retiradas. Ao trocar a visualização, torne a mudança de medida evidente.
- **O que já foi contado?** O ganho desde a compra das posições atuais exclui vendas e proventos. O retorno mensal já considera os proventos. Os pagamentos podem aparecer junto do mês para explicar a renda, sem serem somados de novo ao retorno.
- **O que sabemos de fato?** Zero, dado ausente e atualização pendente levam a decisões diferentes. Um preço de compra ausente pode impedir uma estimativa de imposto. Diga isso junto ao resultado. Se houver cinco meses de histórico, não complete os demais com zeros.
- **De quando é o dado?** Diferencie fechamento e valor atual, agendamento e recebimento, projeção e resultado observado. Antes de chamar algo de “próximo”, confira a data. Uma previsão vencida ainda precisa de confirmação.
- **E se falhar?** Preserve a entrada e dê um caminho para retomar. Uma simulação de exemplo exige identificação clara e escolha consciente. Evite que uma falha do cálculo pessoal produza uma resposta que pareça real.

## Aplicar o raciocínio em cada jornada

### Início e Carteira com sessão

No Início, mantenha o pôr do sol e mostre de quando é o resultado e quais ativos mais pesaram. A contribuição de um ativo para a carteira difere da variação da cotação dele. Identifique quando a lista mostra só os maiores impactos. Nos avisos, comece pelo fato, preserve a incerteza e leve à ação correspondente. Nos atalhos, um ícone e um nome curto podem formar um único alvo.

Na Carteira, preserve o espaço do gráfico e reúna as contas sob ele. Logo e participação permitem comparar bancos. O toque leva ao saldo e à conexão escolhida. A linha do ativo abre o histórico dele. Ao integrar consultas, preserve a busca, os filtros, as posições já vendidas e os links antigos. Em Resultado, Futuro e Imposto, a primeira leitura deve distinguir o que aconteceu, o que é estimado e o que pede ação.

Consulte os componentes em `app/components/home/` e `app/components/carteira/visao/`. Os exemplos de HTML em `assets/` servem para estudar técnicas visuais.

### Conversa, acesso e privacidade

O chat flutuante continua a tarefa atual. Só o campo ocupa a página em repouso. Ao abrir uma janela ou editar outro campo, deixe espaço para a tarefa e preserve o rascunho. Confira o fim da página, inclusive rodapé e preferências de cookies. Com o olho fechado, procure valores também nos detalhes, gráficos, rótulos acessíveis e perguntas sugeridas.

No primeiro acesso, deixe claro o próximo passo e o que acontecerá com os dados. Diferencie uma conta ainda não conectada de uma sincronização em andamento ou com erro. Ao corrigir um campo ou trocar de canal, mantenha a intenção de origem. Verifique o percurso com o teclado aberto.

### Calculadoras, rankings e conteúdo

Use `app/pages/calculadora/preco-teto/index.vue` e os componentes compartilhados de cada família como referência. Uma ferramenta pública entrega a resposta possível antes de pedir cadastro. Ao trocar ativo, cenário ou filtro, confira se resultado, gráfico, lista, alerta e conversa ainda falam da mesma escolha. Na busca de um ranking, preserve a posição original quando o critério continuar o mesmo.

A conversa deve responder à próxima pergunta útil. Quem já calculou um preço pode querer saber quanto uma compra pesaria na própria carteira. Diferencie exemplo, contato e recurso disponível. Respeite o canal escolhido, sem inserir saldos ou identificadores pessoais em URLs nem enviar mensagens automaticamente.

Em páginas longas, separe a ferramenta da leitura aprofundada. Agrupe o guia por assunto e mantenha as dúvidas fáceis de localizar. Numa revisão visual, preserve no HTML servido o conteúdo de busca, a ordem dos títulos, links internos, metadados, URL canônica e dados estruturados. Mantenha fórmulas, avisos obrigatórios, consentimentos e condições da oferta no contexto da decisão.

## Como saber se melhorou

Compare o mesmo percurso antes e depois. Primeiro, só role. É possível explicar o resultado e perceber suas limitações? Depois, investigue um detalhe, confira a conta e volte. A seleção, o foco e a posição na página continuam lá? Por fim, escolha o caso mais capaz de expor um erro na proposta. Uma tela com um banco pode ficar ótima e falhar com quatro. Um ganho pode parecer claro enquanto uma perda fica ambígua.

Faça essa leitura em celular estreito e desktop, incluindo as larguras em que a composição muda. Observe alvos de toque, foco, contraste, números longos e o espaço ocupado por elementos fixos. Se a execução usar dados simulados, registre esse limite. Não atribua ganho de conversão a uma mudança visual sem medição.

Quando a tarefa incluir verificação automatizada, há roteiros locais em `scripts/` para `preco-teto.mjs`, `controles-calculadoras.mjs`, `calculadoras.mjs` e `rankings.mjs`. Escolha o pertinente. A partir da pasta da skill, use o endereço do Nuxt local e uma pasta de capturas, por exemplo `node scripts/preco-teto.mjs http://127.0.0.1:3567 "$(mktemp -d)"`. Use a API de teste para conferir a continuação da conversa.
