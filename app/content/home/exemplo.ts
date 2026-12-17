// A carteira de exemplo das peças da home nova (14/12/2026). Os números são os
// mesmos em todas as peças (a janela da abertura, o cartão dos bancos, os avisos)
// e somam: 61.240,18 + 47.905,30 + 38.114,92 + 16.220,12 = 163.480,52. É
// ilustração, e a página diz isso onde ela aparece.

/** Para onde vai todo "Conectar minha carteira" do visitante: o quiz do /assinar, com a origem "home". */
export const DESTINO_CONECTAR = '/assinar?quiz=1&de=home'

export const PATRIMONIO_EXEMPLO = 'R$ 163.480,52'

export const CONTAS_EXEMPLO = [
  { nome: 'Nubank', logo: '/icons/bancos/nubank.svg', valor: 'R$ 61.240,18', parte: 37.46, peso: 0.9 },
  { nome: 'Inter', logo: '/icons/bancos/inter.svg', valor: 'R$ 47.905,30', parte: 29.3, peso: 0.55 },
  { nome: 'BTG', logo: '/icons/bancos/btg.svg', valor: 'R$ 38.114,92', parte: 23.32, peso: 0.32 },
  { nome: 'Rico', logo: '/icons/bancos/rico.svg', valor: 'R$ 16.220,12', parte: 9.92, peso: 0.16 },
] as const

/** A faixa "junta o que você tem em mais de 100 bancos e corretoras". */
export const BANCOS_DA_FAIXA = [
  { nome: 'Nubank', logo: '/icons/bancos/nubank.svg' },
  { nome: 'Itaú', logo: '/icons/bancos/itau.svg' },
  { nome: 'Inter', logo: '/icons/bancos/inter.svg' },
  { nome: 'BTG', logo: '/icons/bancos/btg.svg' },
  { nome: 'XP', logo: '/icons/bancos/xp.svg' },
  { nome: 'Rico', logo: '/icons/bancos/rico.svg' },
] as const

// O gráfico e o total cobrem os mesmos meses fechados. Dezembro aparece
// separado na conversa, com um pagamento recebido e os demais previstos.
export const PROVENTOS_EXEMPLO = {
  periodo: 'Janeiro a novembro',
  total: 'R$ 4.218,40',
  meses: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov'],
  barras: [75, 83, 87, 96, 100, 95, 37, 65, 96, 77, 92],
} as const
