// Dados fictícios compartilhados pela abertura, pelo quiz e pelo retrato.
// A conversa ilustra uma pergunta do cliente. O aviso ativo é o de proventos.
import type { Retrato } from '~/utils/quizAssinatura'

export const CONVERSAS = {
  risco: {
    tema: 'Risco',
    pergunta: 'E se a Vale cair 20%?',
    destaque: 'Queda de 2,4% (R$ 3.924).',
    detalhe: 'Se só a Vale cair, os outros 88% ficam iguais.',
  },
  queda: {
    tema: 'Queda',
    pergunta: 'Vale caiu 4,1%. E minha carteira?',
    destaque: 'Caiu 0,5%.',
    detalhe: 'Só 12% da carteira está em Vale.',
  },
  proventos: {
    tema: 'Proventos',
    pergunta: 'E quanto falta este mês?',
    destaque: 'Faltam R$ 761,45.',
    detalhe: 'O mês soma R$ 912,07.',
  },
  indo: {
    tema: 'Retorno',
    pergunta: 'Ganhei mais que a bolsa no último ano?',
    destaque: 'Sim, 14,2% contra 9,8%.',
    detalhe: 'Você superou o Ibovespa em 4,4 pontos percentuais.',
  },
  somado: {
    tema: 'Saldo',
    pergunta: 'Quanto tenho investido no total?',
    destaque: 'Você tem R$ 163.480,52.',
    detalhe: '46% em ações, 27% em renda fixa, 22% em FIIs e 5% em caixa.',
  },
} satisfies Record<Retrato | 'queda', { tema: string, pergunta: string, destaque: string, detalhe: string }>
