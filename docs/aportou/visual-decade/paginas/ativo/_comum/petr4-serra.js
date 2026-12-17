// A serra da PETR4: uma ILUSTRAÇÃO, não a série real. Pontes de semente fixa entre âncoras tiradas do
// texto da própria página (11/12/2026): fechamento de R$ 39,84, anterior de R$ 41,42, +32,49% em
// 12 meses, mínima de 52 semanas de R$ 29,53 e máxima de R$ 59,79. Os cinco anos são inventados
// antes desse trecho. No site, a série vem do histórico real.
(() => {
  const DIA = AV.DIA, HOJE = Date.UTC(2026, 11, 11);
  const inicio12 = 39.84 / 1.3249;
  const ano = AV.ponte(4401, [[0, inicio12], [14, 29.53], [62, 36.4], [118, 45.2], [176, 59.79], [214, 47.6], [248, 41.42], [249, 39.84]], .016)
    .map((v) => Math.min(59.79, Math.max(29.53, v)));
  const antes = AV.ponte(9127, [[0, 21.6], [260, 27.9], [470, 38.6], [690, 32.8], [880, 37.9], [1000, inicio12]], .017);
  const comData = (vals, dias) => vals.map((v, i) => ({ t: HOJE - (vals.length - 1 - i) * (dias / (vals.length - 1)) * DIA, v }));
  const S = {
    '12M': comData(ano, 365),
    '6M': comData(ano.slice(-126), 182),
    '1M': comData(ano.slice(-22), 30),
    '5A': comData([...antes.slice(0, -1), ...ano], 365 * 5),
  };
  AV.seriePETR4 = (p) => S[p] || S['12M'];
  AV.PETR4_HOJE = HOJE;
})();
