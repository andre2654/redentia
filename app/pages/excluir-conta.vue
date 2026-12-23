<script setup lang="ts">
// /excluir-conta (23/12/2026): como excluir a conta, para quem não consegue ou não quer entrar antes de ler. As
// lojas de aplicativo pedem um endereço público assim. É noindex e fica fora do sitemap, da busca e do llms.txt:
// quem chega vem da Política de Privacidade ou da loja.
//
// O texto só diz o que a API faz (DELETE /auth/me), o que o aplicativo já promete para o pedido por e-mail
// ("em até 7 dias") e a devolução que os Termos já dão. A lista do que é apagado é a mesma da confirmação em /conta.
// O que não sai junto fica dito: se a API passar a apagar mais, a seção muda com ela. Mesmo gabarito das páginas
// legais (institucional/privacy).
import type { LegalDocData } from '~/types/legal'
import {
  APAGADO_COM_A_CONTA, DEVOLUCAO_AO_EXCLUIR, ENTRAR_PARA_EXCLUIR, ESCREVER_PARA_DEVOLUCAO, ESCREVER_PARA_EXCLUIR,
} from '~/utils/excluirConta'
import { EMAIL_SUPORTE } from '~/utils/json-ld'

const suporte = { text: EMAIL_SUPORTE, href: ESCREVER_PARA_EXCLUIR }

const doc: LegalDocData = {
  eyebrow: 'Sua conta',
  title: 'Excluir a conta',
  intro: [
    { kind: 'p', text: `A conta da ${MARCA.nome} é a mesma no site e no aplicativo do iPhone. Você pode excluir a sua por qualquer um dos dois, quando quiser. Não dá para desfazer.` },
  ],
  sections: [
    {
      id: 'pelo-site',
      title: 'Pelo site',
      blocks: [
        { kind: 'list', items: [
          { text: [
            { text: 'Entre na sua conta e abra ' },
            { text: 'Excluir a conta', href: ENTRAR_PARA_EXCLUIR },
            { text: ', no fim da parte Segurança.' },
          ] },
          { text: 'Toque em “Excluir a conta” e leia o que é apagado.' },
          { text: 'Digite EXCLUIR e toque em “Excluir a conta agora”.' },
        ] },
      ],
    },
    {
      id: 'pelo-aplicativo',
      title: 'Pelo aplicativo no iPhone',
      blocks: [
        { kind: 'list', items: [
          { text: 'Toque no símbolo da conta, no alto da tela.' },
          { text: 'Toque no seu nome.' },
          { text: 'Toque em “Excluir conta” e confirme.' },
        ] },
      ],
    },
    {
      id: 'o-que-e-apagado',
      title: 'O que é apagado',
      blocks: [
        { kind: 'list', ordered: false, items: [
          { text: 'O seu cadastro: nome, e-mail, celular e CPF' },
          ...APAGADO_COM_A_CONTA.map((text) => ({ text })),
        ] },
        // a autorização é dada no banco, e lá a pessoa também a vê e encerra (o guia /guia/open-finance diz a fonte)
        { kind: 'p', text: 'As autorizações do Open Finance também podem ser encerradas no aplicativo de cada banco.' },
      ],
    },
    {
      id: 'assinatura',
      title: 'A assinatura',
      blocks: [
        { kind: 'p', text: 'Se você tem assinatura, ela é encerrada na hora, sem esperar o fim do período.' },
        { kind: 'p', text: [
          { text: `${DEVOLUCAO_AO_EXCLUIR} ` },
          { text: EMAIL_SUPORTE, href: ESCREVER_PARA_DEVOLUCAO },
          { text: '. A regra está nos ' },
          { text: 'Termos de Uso', href: '/institucional/terms#cancelamento-usuario' },
          { text: '.' },
        ] },
      ],
    },
    {
      id: 'em-quanto-tempo',
      title: 'Em quanto tempo',
      blocks: [
        { kind: 'p', text: 'Pelo site e pelo aplicativo, na hora. A sessão termina em todos os aparelhos.' },
        { kind: 'p', text: 'Quando o pedido chega por e-mail, em até 7 dias.' },
      ],
    },
    {
      id: 'o-que-nao-sai-junto',
      title: 'O que não sai junto',
      blocks: [
        { kind: 'list', ordered: false, items: [
          { text: 'As conversas com a IA, no site e no WhatsApp, e as anotações que ela faz a partir delas. No site, você apaga cada conversa na lista de conversas.' },
          { text: 'O histórico da sua carteira: o valor em cada dia, com os ativos que ela tinha, e a última vez que você a abriu. Ele fica ligado só a um número, sem nome, e-mail nem CPF.' },
          { text: 'Os registros que a lei manda guardar, como os de pagamento.' },
          { text: 'Códigos feitos a partir do e-mail, do CPF ou do celular, para evitar fraude e respeitar quem pediu para não receber mensagens. Eles não mostram os dados originais.' },
          { text: 'As cópias de segurança feitas antes da exclusão.' },
        ] },
        // antes: depois da exclusão o suporte já não acha esses dados pelo e-mail da pessoa
        { kind: 'p', text: [
          { text: 'Para apagar também as conversas, as anotações e o histórico da carteira, escreva para ' },
          suporte,
          { text: ' antes de excluir a conta.' },
        ] },
        { kind: 'p', text: [
          { text: 'A ' },
          { text: 'Política de Privacidade', href: '/institucional/privacy' },
          { text: ` explica como a ${MARCA.nome} guarda e usa os dados.` },
        ] },
      ],
    },
    {
      id: 'sem-acesso',
      title: 'Se você não consegue entrar',
      blocks: [
        { kind: 'p', text: [
          { text: 'Escreva para ' },
          suporte,
          { text: ' e peça a exclusão. Use o e-mail da conta. Se você perdeu o acesso a ele, escreva de outro: antes de excluir, o suporte confirma que a conta é sua.' },
        ] },
        { kind: 'p', text: 'As contas de escritório, usadas por mais de uma pessoa, também são excluídas pelo suporte.' },
      ],
    },
  ],
}

usePageSeo({
  title: 'Excluir a conta',
  description: `Como excluir a sua conta da ${MARCA.nome} pelo site ou pelo aplicativo, o que é apagado, em quanto tempo e como pedir por e-mail.`,
  path: '/excluir-conta',
  robots: 'noindex, follow',
})
</script>

<template>
  <div>
    <LegalHero :eyebrow="doc.eyebrow" :title="doc.title" />
    <LegalDoc :intro="doc.intro" :sections="doc.sections" toc />
  </div>
</template>
