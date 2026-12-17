# Acesso e assinatura pelo WhatsApp

## Como funciona

O link da conversa carrega um identificador opaco de uso único no fragmento do endereço. A página o remove antes da inicialização dos scripts de medição. Se faltar login, a mesma aba guarda o identificador temporariamente em `sessionStorage` e o remove na volta. A validade efetiva é de dez minutos a partir da emissão no servidor. Não inclua esse identificador em eventos, logs, parâmetros de redirecionamento ou chamados de suporte.

- Em `/verificar-whatsapp`, quem está sem sessão entra por e-mail ou por um provedor social configurado. A página mostra os quatro últimos dígitos de `/auth/me`. Só o toque em “Confirmar meu número” envia o identificador para `POST /me/verificar-whatsapp`. A confirmação não altera as preferências de avisos.
- Em `/checkout-whatsapp`, a sessão comum pode usar o PIN pelo WhatsApp. A consulta a `/me/entitlements` distingue acesso ativo, pendência e contratação. Quem vai assinar confere as condições antes da validação em `POST /billing/whatsapp`. Após a validação, o fluxo utiliza o formulário do titular e o checkout da Aportou. Voltar ao formulário ou repetir a abertura do pagamento na mesma tela dispensa uma segunda validação. Se faltam CPF ou e-mail, a elegibilidade para o teste ainda pode mudar.
- Se a API recusar a chave, a pessoa pode pedir outro link. Se a rede falhar, pode revisar e tentar novamente. A resposta do servidor prevalece se a chave já tiver sido consumida.

## Dependência para homologação de ponta a ponta

Na referência local do Backend (`origin/main`, `b0a69b1`), `VerificacaoDoWhatsApp::link` e `CheckoutDoWhatsApp::abrir` montam os links com o domínio fixo `aportou.com.br`. Para testar o percurso completo em homologação, é preciso que o emissor da instância de teste aponte para a origem de homologação, com conta e cache isolados, canal de teste e Stripe em modo de teste com retorno para essa mesma origem. Não reaproveite links de produção.

A demonstração visual usa respostas locais e uma conta fictícia. A abertura do checkout termina em indisponibilidade simulada, permitindo conferir a recuperação sem gerar uma sessão de pagamento. O envio e a entrega dos códigos, os provedores sociais, o vínculo persistido, o portal e o retorno do Stripe ainda precisam de validação com os serviços de homologação.
