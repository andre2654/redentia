# monta cada página do funil: troca os marcadores (LOGO, LOGOFECHO, ZAP, BAND) pelas peças copiadas da home
# uso: python3 montar.py  (lê <página>/fonte.html, escreve <página>/index.html)
import os
aqui = os.path.dirname(os.path.abspath(__file__))
ler = lambda n: open(os.path.join(aqui, 'comum', n)).read().strip()
PECAS = {
  'LOGOFECHO': ler('logo-fecho.svg.txt'),
  'LOGO': ler('logo.svg.txt'),
  'ZAP': ler('zap.svg.txt'),
  'BAND': '<svg viewBox="404 -12 74 60" aria-hidden="true"><path d="M408 44 V0 H444 C456 0 466 -2 472 -8 C474 8 466 23 448 23 H433 C419 23 410 31 408 44 Z"/></svg>',
}
for p in ['assinar', 'login', 'conectar', 'conta']:
  f = os.path.join(aqui, p, 'fonte.html')
  if not os.path.exists(f): continue
  h = open(f).read()
  for k in ['LOGOFECHO', 'LOGO', 'ZAP', 'BAND']: h = h.replace('{{' + k + '}}', PECAS[k])
  open(os.path.join(aqui, p, 'index.html'), 'w').write(h)
  print('montada', p)
