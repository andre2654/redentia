<?php
// Uso offline. Os retornos são sintéticos, em poder de compra de hoje.
// O motor e as sementes são os mesmos para os três perfis, sem acessar contas.
require $argv[1].'/MonteCarloEngine.php';

use App\Services\Simulation\MonteCarloEngine;

$motor = new MonteCarloEngine();
mt_srand(7);
$pool = [];
for ($i = 0; $i < 1300; ++$i) {
    $u = max(1e-12, mt_rand(1, PHP_INT_MAX - 1) / PHP_INT_MAX);
    $v = mt_rand(0, PHP_INT_MAX - 1) / PHP_INT_MAX;
    $pool[] = sqrt(-2 * log($u)) * cos(2 * M_PI * $v) * 0.22 / sqrt(252);
}
$base = array_fill(0, 60, 1.04 ** (1 / 12) - 1);
$inicio = 163480.52;
$perfis = [];
foreach (['rf' => 0.15, 'eq' => 0.55, 'ac' => 0.90] as $nome => $beta) {
    $r = $motor->run($inicio, 60, $pool, $base, $base, $beta, [], 0.035,
        2000, 21, 'aportou-home-v1', 1.035 ** (1 / 12) - 1);
    // A ilustração usa um ponto por trimestre. Percentis diretamente do motor.
    $trimestres = static function (array $serie) use ($inicio): array {
        $p = [$inicio];
        for ($m = 2; $m < 60; $m += 3) {
            $p[] = $serie[$m];
        }
        return $p;
    };
    $perfis[$nome] = [
        array_map($trimestres, $r['paths']),
        $trimestres($r['p10']), $trimestres($r['p50']), $trimestres($r['p90']),
    ];
}
echo json_encode($perfis, JSON_THROW_ON_ERROR);
