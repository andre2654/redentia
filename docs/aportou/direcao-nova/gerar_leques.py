"""Gera os leques dos 2.000 cenários da home nova (ilustração do método, carteira de exemplo).

    python3 docs/aportou/direcao-nova/gerar_leques.py ../../Backend

Escreve app/content/home/leques.ts (o leque "equilibrada", que sai no HTML do
servidor) e app/content/home/leques-outros.ts (renda fixa e ações, baixados só quando a pessoa
mexe no controle). Sorteio com semente fixa: o mesmo desenho e os mesmos números em toda geração.
São números de exemplo; o número da carteira de verdade vem do motor de cenários, na /carteira.
"""
import json, os, subprocess, sys, shutil
from pathlib import Path

pasta = Path(__file__).resolve().parent
if len(sys.argv) != 2:
    sys.exit(f'Uso: python3 {sys.argv[0]} <pasta do Backend>')
motor = Path(sys.argv[1]).resolve() / 'app/Services/Simulation'
if shutil.which('php'):
    cmd = ['php', str(pasta / 'cenarios.php'), str(motor)]
else:
    cmd = ['docker', 'run', '--rm', '--network=none', '-v', f'{motor}:/motor:ro',
           '-v', f'{pasta}:/demo:ro', 'redentia-php-test', 'php', '/demo/cenarios.php', '/motor']
perfis = json.loads(subprocess.check_output(cmd))
V0 = perfis['eq'][0][0][0]
PASSOS, N = 20, 2000

def simular(k):
    cam, *quantis = perfis[k]
    assert len(cam) == N
    cam.sort(key=lambda p: p[-1])
    for q, serie in zip([.10, .50, .90], quantis):
        pos = (N - 1) * q
        i = int(pos)
        valor = cam[i][-1] + (pos - i) * (cam[i+1][-1] - cam[i][-1])
        assert abs(serie[-1] - valor) <= .00501
    return (cam, *quantis)

def mil(v):
    return 'R$ %d mil' % round(v / 1000)


def milhar(n):
    return ('%d' % n)[:-3] + '.' + ('%d' % n)[-3:]


def leque(k, faixa):
    W, H, esq, dir_, topo, pe, n_des = 1040, 420, 18, 12, 12, 20, 130
    cam, q10, q50, q90 = simular(k)
    lo, hi = faixa
    X = lambda s: esq + (W - esq - dir_) * s / PASSOS
    Y = lambda v: topo + (hi - v) / (hi - lo) * (H - topo - pe)
    liso = lambda p: [p[0]] + [(p[i - 1] + 2 * p[i] + p[i + 1]) / 4 for i in range(1, len(p) - 1)] + [p[-1]]
    d = lambda p: 'M' + 'L'.join('%d %d' % (round(X(s)), round(max(-4, min(H - pe + 2, Y(v))))) for s, v in enumerate(liso(p)))
    baldes = [[] for _ in range(5)]
    passo = N / n_des
    for i in range(n_des):
        baldes[min(4, i * 5 // n_des)].append(d(cam[int(i * passo + passo / 2)]))
    return {
        'w': W, 'h': H, 'base': H - pe, 'topo': topo,
        'anos': [round(X(a * PASSOS / 5)) for a in range(6)],
        'finos': [''.join(b) for b in baldes],
        'q': [d(q90), d(q50), d(q10)],
        'hoje': [round(X(0)), round(Y(V0))],
        'valores': [mil(q90[-1]), mil(q50[-1]), mil(q10[-1])],
        'acima': milhar(sum(1 for p in cam if p[-1] > V0)),
        'abaixo': sum(1 for p in cam if p[-1] < V0),
    }


def faixa_comum():
    cam = simular('ac')[0]
    return (cam[6][-1], cam[int(N * .955)][-1])


CAB = '// GERADO por docs/aportou/direcao-nova/gerar_leques.py. Não edite à mão: rode o script.\n// Ilustração do método dos 2.000 cenários com uma carteira de exemplo de R$ 163.480,52.\n'
TIPO = '''export interface LequeDaHome {
  w: number; h: number; base: number; topo: number
  /** x de hoje, 1 ano ... 5 anos */
  anos: number[]
  /** cinco feixes de caminhos finos, do mais baixo ao mais alto (um <path> cada) */
  finos: string[]
  /** otimista, do meio, pessimista */
  q: string[]
  hoje: number[]
  valores: string[]
  /** em quantos dos 2.000 a carteira termina maior do que hoje */
  acima: string
  abaixo: number
}
'''
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'app', 'content', 'home')
F = faixa_comum()
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
eq = leque('eq', F)
open(os.path.join(raiz, 'leques.ts'), 'w').write(CAB + TIPO + '\nexport const LEQUE_EQUILIBRADA: LequeDaHome = ' + js(eq) + '\n')
open(os.path.join(raiz, 'resumo.ts'), 'w').write(CAB + 'export const RESUMO_EQUILIBRADA = ' + js(eq['valores']) + ' as const\n'
    + 'export const ABAIXO_EQUILIBRADA = ' + str(eq['abaixo']) + '\n')
open(os.path.join(raiz, 'leques-outros.ts'), 'w').write(CAB + "import type { LequeDaHome } from './leques'\n\nexport const LEQUE_RENDA_FIXA: LequeDaHome = " + js(leque('rf', F)) + '\n\nexport const LEQUE_ACOES: LequeDaHome = ' + js(leque('ac', F)) + '\n')
for k in ('rf', 'eq', 'ac'):
    g = leque(k, F)
    print(k, g['acima'], g['abaixo'], g['valores'])
