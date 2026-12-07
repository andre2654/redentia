// O número gigante das calculadoras no topo azul (site novo, 07/12/2026). As
// contas devolvem o resultado já formatado ("R$ 410.238", "7,2%", "R$ 1,02 mi");
// o corte em moeda, valor e sufixo é o partesDoNumero dos rankings
// (utils/rankingCalmo.ts). Aqui só o tamanho: nenhuma conta muda.

/**
 * O tamanho do número no computador (maximo) e no celular (minimo), em px, para
 * caber na coluna: o NuAzulNumero vai a 156px com até seis caracteres ("32,41");
 * "1.130.244" com a moeda passaria da metade da coluna e bateria no texto ao
 * lado. A largura conta ~0,58em por caractere (pontos e vírgulas são mais
 * estreitos: a conta folga), ~0,5em para a moeda pequena e ~0,42em por
 * caractere do sufixo (que sai a .4em).
 */
export function tamanhoDoAzul(
  p: { valor: string; moeda?: string; sufixo?: string },
  larguraPc = 600,
  larguraCel = 330,
): { maximo: number; minimo: number } {
  const ems = p.valor.length * 0.58 + (p.moeda ? 0.5 : 0) + (p.sufixo ? p.sufixo.trim().length * 0.26 + 0.1 : 0)
  const base = Math.max(ems, 1)
  const maximo = Math.max(64, Math.min(156, Math.floor(larguraPc / base)))
  const minimo = Math.max(40, Math.min(72, Math.floor(larguraCel / base)))
  return { maximo, minimo: Math.min(minimo, maximo) }
}

/**
 * O "Esta conta" do seletor da conversa: o que vai junto da pergunta enquanto
 * ele estiver escolhido (o mesmo formato da preço teto). `linhas` é o resumo
 * da conta em texto; a última frase lembra que é conta, não recomendação.
 */
export function contextoDaConta(id: string, rotulo: string, rota: string, linhas: string[]) {
  return {
    rotulo: 'Esta conta',
    icone: 'calculadoras' as const,
    chat: {
      id,
      tipo: 'calculadora',
      rotulo,
      rota,
      texto: [...linhas.filter(Boolean), 'É a conta da calculadora com os números informados, não recomendação de compra ou venda.'].join(' '),
    },
  }
}
