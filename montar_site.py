"""Monta o site do app (GitHub Pages) a partir do jogo completo: manifest, service worker (offline + atualiza sozinho) e ícones."""
import time, shutil
SRC = '/home/claude/rpg/jogo/index.html'
import re
h = open(SRC, encoding='utf-8').read()
versao = re.search(r'window\.VERSAO_APP="([\d-]+)"', h).group(1)   # a mesma que aparece no fim das Configurações
cab = ('<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#0a0814">'
       '<link rel="icon" href="icone_192.png"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes">')
h = h.replace('<head>', '<head>' + cab, 1)
reg = ("<script>if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))"
       "addEventListener('load',()=>navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{}));</script>")
h = h.replace('</body>', reg + '</body>', 1) if '</body>' in h else h + reg
open('site/index.html', 'w', encoding='utf-8').write(h)
open('site/sw.js', 'w').write(open('sw_modelo.js').read().replace('__VERSAO__', versao))
open('site/versao.txt', 'w').write(versao + '\n')
print('site montado, versão', versao)
