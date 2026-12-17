# Aportou B2C · Plano para chegar a 10

15 de dezembro de 2026 · Home, questionário, assinatura, primeira carteira e WhatsApp

A aposta é que uma resposta sobre o próprio dinheiro dá ao cliente um motivo para voltar. A primeira prova deve caber na abertura da home. A segunda precisa acontecer com os dados do cliente depois da conexão. A terceira é o cliente voltar por vontade própria.

As notas são avaliações de interface. As metas abaixo são propostas para decidir se vale subir cada nota. Os testes com clientes e os resultados de conversão ainda estão pendentes.

## Implementação de 15/12

A home mostra o filme sob demanda e mantém a conversa interativa. As opções entram em sequência, a bandeira reage à escolha do banco e o resultado revela o gráfico escolhido. O modo de movimento reduzido usa imagens estáticas. Nenhuma animação acrescenta uma etapa ao cadastro.

O tema escolhido acompanha o quiz, a volta do banco na mesma aba e a sugestão de primeira pergunta. O rascunho do quiz expira em 30 minutos, sem contato, código, CPF ou autorização. A terceira resposta é uma preferência de demonstração. O aceite dos avisos continua separado.

### Publicação e medição

1. Publicar primeiro o backend de `feat/aportou-whatsapp-ativacao`, com a migração `2026_12_15_220000_create_aportou_ativacao` e os processos de fila atualizados. Verificar as credenciais da Meta e a liberação do canal. Só há oferta pública de exemplos quando `WHATSAPP_CONVERSA_ENABLED` está ativo e `WHATSAPP_CONVERSA_USUARIOS=*`. Manter a restrição existente durante um piloto fechado.
2. Publicar o frontend de `feat/skill-aportou-identidade`. Validar o play e o avanço do vídeo no servidor de arquivos. Conferir a conversa de exemplo, a volta ao quiz e um assinante com dados de teste. O clique abre uma pergunta editável. O envio é sempre da pessoa.
3. Deixar `NUXT_PUBLIC_TESTE_APORTOU` vazio até definir a linha de base. Habilitar um teste por vez, começando por `titulo`, depois `botao` e por último `carteira`. O sorteio usa a escolha de análise já concedida e fica estável no navegador. A recusa mantém a experiência padrão.
4. Rodar `php artisan aportou:ativacao titulo` ou trocar o argumento pelo teste ativo. O relatório aguarda 15 dias para cobrir até sete dias para ativação e o retorno nos sete dias seguintes. Conferir resultados por origem e dispositivo. A visita é deduplicada por teste no navegador. O vínculo com a conta depende de concluir o quiz no mesmo navegador.
5. Interpretar “Resposta 7d” como a primeira resposta registrada com uso de ferramenta de carteira e envio aceito. A consulta à ferramenta não prova a precisão, leitura ou utilidade da resposta. “Volta D1–7” exige outra entrada respondida em dia posterior. “Com pagamento” indica que uma assinatura criada na janela já tem fatura paga na consulta. Para uma decisão sobre receita, conferir a data da primeira cobrança no faturamento.

### Evidência pendente

O teste local usa dados fictícios, respostas simuladas de serviços e banco de testes isolado. A avaliação com dez clientes, os aparelhos físicos, o canal real e o resultado de conversão e retenção continuam pendentes. As notas abaixo são hipóteses de avaliação da interface.

## O que já foi corrigido na branch

- A abertura demonstra três conversas com uma carteira fictícia. O questionário adapta a demonstração ao interesse escolhido antes de pedir e-mail.
- A home e o resultado compartilham os valores gerados pelo motor de cenários com entradas sintéticas. O gráfico mostra perdas e ganhos sem arrastar para o lado.
- O menu separa ferramentas de rankings. Em uma janela de 1.152 × 915 px, o painel do visitante passou de 1.377 para 422 px de altura. Em telas baixas, a lista rola sem empurrar a prévia.
- A chamada final perdeu a segunda marca gigante. O rodapé mantém o mapa, a newsletter e os links institucionais. Na home do visitante, o campo do chat acompanha a rolagem abaixo da carteira de exemplo.

## Reavaliação da interface em 15/12

As notas representam julgamento de interface após os ajustes. A última coluna indica o que impede uma nota máxima. A avaliação de navegação considera as interações de cada dispositivo.

| Critério | Celular | Desktop | Falta validar |
|---|---|---|---|
| Identidade visual | 9,5 | 9,5 | Continuidade entre a tela de assinatura e a carteira conectada com dados reais. |
| Percepção de valor | 9,3 | 9,5 | Compreensão em cinco segundos, incluindo a primeira visita com cookies em telas pequenas. |
| Demonstração do WhatsApp | 9,5 | 9,5 | Envio, qualidade da resposta e retorno ao site pelo canal real. |
| Navegação | 9,3 | 9,5 | Teclado virtual, Safari e retorno do aplicativo do banco. |
| Potencial de conversão | 9,0 | 9,0 | Taxa de primeira carteira conectada e recorrência após a primeira resposta. |

Alturas em pixels CSS no Chromium, com o aviso de cookies dispensado, os grupos do rodapé em repouso e as seções fora da tela renderizadas. O antes corresponde à versão imediatamente anterior a esta revisão.

| Largura | Rodapé antes → depois | Página antes → depois |
|---|---|---|
| 390 px | 2.329 → 1.036 | 9.366 → 5.157 |
| 1.440 px | 1.685 → 689 | 7.106 → 5.877 |

## Critérios para considerar 10

| Critério | Histórico inicial | Entrega prevista no plano | Evidência de conclusão proposta |
|---|---|---|---|
| Identidade visual | 9 → 9 | Alinhar o cabeçalho, a chamada final, o resultado azul e a primeira tela da carteira. Definir uma hierarquia comum de títulos, botões, superfícies e estados de foco. | Revisão lado a lado em celular e desktop, com um único encerramento, uma ação principal por etapa e nenhuma quebra de tema, contraste ou foco nas telas críticas. |
| Percepção rápida de valor | 6 → 9 | Explicar com uma pergunta e uma resposta por que o saldo do cliente mudou. Mostrar a primeira resposta sem exigir interação. | Em um teste de cinco segundos com dez pessoas novas, pelo menos oito explicam espontaneamente o benefício para a própria carteira e apontam o próximo passo. |
| Demonstração do WhatsApp | 4 → 9 | Demonstrar aviso de provento seguido de uma pergunta e resposta. Manter o assunto escolhido até a primeira pergunta com dados próprios. | Pelo menos oito em dez completam a tarefa sem ajuda e distinguem exemplo, aviso e conversa real. Uma conta de teste recebe resposta correta em cada percurso habilitado. |
| Experiência mobile | 6,5 → 8,5 | Validar teclado virtual, foco, voltar, interrupção do cadastro e retorno do banco em aparelhos físicos. | Fluxo concluído em Safari no iPhone e Chrome no Android. Nenhum campo, valor ou ação inacessível em 320, 360, 390 e 430 px, paisagem e texto ampliado. |
| Potencial de conversão | 7 → 8,5 | Explicar a sequência e o custo antes de pedir dados. Levar da conexão à primeira resposta útil. | Experimento com melhora confiável na primeira carteira conectada por visitante e sem piora relevante na primeira cobrança bem-sucedida, cancelamento ou retorno na primeira semana. |

## Ordem de execução

### 1. Corrigir a expectativa antes do clique · Produto, design e frontend

- [ ] Decidir o texto da abertura comparando duas propostas. A versão de referência mantém “Sua carteira é boa? Testamos em 2.000 cenários”. A alternativa começa com “Por que minha carteira caiu hoje?” e mostra “A Vale caiu 4,1%. Sua carteira caiu 0,5% porque só 12% estavam em Vale.” Manter a etiqueta de exemplo visível.
- [ ] Na primeira comparação, variar apenas o título e o apoio. Preservar botão, preço, demonstração e tráfego. Na rodada seguinte, testar “Ver como funciona” ou “Começar pelas 3 perguntas” contra “Conectar minha carteira”, que hoje abre o questionário.
- [x] Antes de pedir e-mail, distinguir conta gratuita, exemplo, assinatura com cartão e conexão de leitura. Usar preço e elegibilidade vindos do produto. Para quem escolheu e-mail, explicar antecipadamente por que a etapa de assinatura ainda exige WhatsApp onde o aceite é obrigatório.
- [x] Verificar a abertura com o aviso de cookies visível. Manter a resposta legível em telas curtas. Revisar também o estado de quem já entrou e ainda não conectou bancos.

**Arquivos principais** · `HomeNovaAbertura.vue`, `HomeNovaFim.vue`, `AssinaturaQuiz.vue`, `AssinaturaQuizRetrato.vue` e `HomeAgoraFrase.vue`.

### 2. Fazer o WhatsApp cumprir a promessa · Frontend, backend e produto

| Situação | Experiência proposta |
|---|---|
| Visitante sem conta | Explorar a demonstração no site sem sair para outro aplicativo. Se o canal estiver aberto a visitantes, explicar antes do clique que o atendimento inicial orienta o cadastro. |
| Conta sem assinatura | Explicar como obter acesso à conversa e preservar o interesse escolhido ao voltar para a assinatura. |
| Assinante sem carteira ou com sincronização pendente | Oferecer conexão ou acompanhar a atualização. Identificar exemplos e dados ainda indisponíveis. |
| Assinante com carteira atualizada | Abrir uma pergunta pronta, editável e sem valores pessoais na URL. Deixar o envio a cargo do cliente. Conferir a resposta com a carteira e a data de referência. |
| Canal indisponível, restrito ou sem resposta | Oferecer continuação no site e indicar como retomar. Manter uma saída clara mesmo se o cliente não tiver o aplicativo instalado. |

- [ ] Usar um exemplo com começo, meio e fim. “Entraram R$ 150,62 de GARE11.” → “Quanto falta cair este mês?” → “Faltam R$ 761,45 dos R$ 912,07 previstos.” Conferir dados e disponibilidade com uma conta de teste.
- [ ] Testar a partir do link real de entrada. Em `Backend/app/Services/WhatsAppConversa.php`, os retornos dependem de liberação, conta e assinatura. Visitantes podem receber convite ou ficar fora da liberação. Uma conta sem acesso pode receber um link para assinar. Não oferecer resposta personalizada imediata nesses casos.
- [x] Separar preferência e autorização. Hoje a pergunta 3 personaliza o exemplo. Caso vire configuração efetiva, incluir persistência, tela para mudar a escolha e confirmação do canal. O resumo das 7h30 continua por e-mail.
- [x] Conferir os quatro interesses, a entrada pelo link do WhatsApp e a retomada do cadastro interrompido no navegador.
- [ ] Repetir o percurso no aplicativo em aparelhos físicos.

**Arquivos principais** · `conversas.ts`, `ConversaAportou.vue`, `quizAssinatura.ts`, `AssinaturaQuiz.vue`, `converse.ts` e o serviço de conversa no backend.

### 3. Testar compreensão e usabilidade · Design e QA

Recrutar dez investidores pessoa física que ainda não conheçam o produto, incluindo iniciantes e pessoas com investimentos em vários bancos. Alternar iPhone e Android. Registrar as palavras da pessoa antes de explicar a proposta. A rodada serve para descobrir atritos. Para estimar conversão, usar o experimento da etapa 4.

1. Mostrar a home por cinco segundos, sem iniciar o vídeo, e esconder. “O que você conseguiria descobrir aqui? O que faria primeiro?”
2. Reabrir. “A Vale caiu. Descubra quanto isso afetou a carteira do exemplo.” Observar se a pessoa distingue a ação da carteira.
3. “Descubra quanto ainda falta receber no mês. De onde vêm esses números?” Verificar se reconhece a demonstração.
4. “Você gostaria de acompanhar por e-mail. Mostre o que faria.” Antes de continuar, perguntar o que será enviado e o que ainda precisa autorizar.
5. “Quando entra o cartão? Quando começa a cobrança? Quando aparecem os seus dados?” Registrar a primeira interpretação.
6. Em ambiente de teste, interromper e retomar o fluxo, voltar do banco e obter a primeira resposta. Verificar teclado, zoom, carregamento, falha e recuperação. Não usar informações financeiras pessoais no teste.

Depois do percurso, perguntar “O que você descobriu pelo WhatsApp? Em que momento entendeu o benefício? Alguma animação atrapalhou?”. Registrar se a pessoa encontrou a demonstração sem precisar tocar no vídeo.

Corrigir primeiro qualquer erro que impeça concluir uma tarefa ou induza a uma interpretação errada sobre cobrança, autorização ou origem dos dados. Repetir as tarefas afetadas com novos participantes.

### 4. Medir se o WhatsApp muda o resultado · Dados e engenharia

- [ ] Auditar a sequência existente de `whatsapp_exemplo`, `whatsapp_abrir`, `quiz_aberto`, `quiz_resultado`, `quiz_oferta`, `begin_checkout` e `assinatura_iniciada`. Validar a deduplicação. Abrir o link mede intenção.
- [ ] Confirmar ou instrumentar no backend a primeira sincronização com posições, a primeira resposta personalizada enviada com sucesso e uma nova pergunta iniciada pelo cliente em outro dia. Excluir convites, mensagens automáticas e erros. Não registrar texto, telefone, CPF, conta bancária ou saldos nos eventos.
- [ ] Medir a linha de base por dispositivo e origem. Sortear a versão por visitante elegível e mantê-la no retorno. Usar identificação interna permitida para atribuição. Se não houver vínculo confiável entre visita e conta, reportar as etapas separadamente.
- [ ] **Métrica principal** · Visitantes novos que conectam a primeira carteira com posições em até sete dias divididos pelos visitantes novos expostos à versão. Contar cada pessoa uma vez por versão.
- [ ] **Uso recorrente** · Entre os clientes que obtiveram a primeira resposta, medir quantos iniciam outra conversa em um dia posterior até o sétimo dia. Acompanhar também o retorno geral ao produto para quem prefere e-mail.
- [ ] **Decisão** · Antes de começar, definir a melhoria mínima relevante, o tamanho de amostra com a taxa inicial e os limites aceitáveis de cancelamento e perda de conversão paga. Aguardar a janela completa de acompanhamento. Se subir só o clique no WhatsApp, manter a versão de referência e investigar a passagem ao canal.

O primeiro experimento avalia a promessa da home. Para atribuir retenção ao WhatsApp, fazer um segundo teste com assinantes elegíveis, variando apenas a oferta de primeira pergunta depois da conexão. Manter o canal disponível aos dois grupos e comparar por grupo sorteado.
