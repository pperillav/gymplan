#!/usr/bin/env python3
"""Prepara GymPlan para publicar: iconos, manifest y service worker con la lista de archivos.

Uso:  python3 tools/build.py
Para publicar una versión nueva, cambia VERSION en js/ui/device.js y vuelve a ejecutar este script:
la app instalada mostrará "Hay una versión nueva" y se actualizará sin perder datos.
"""
import json
import math
import re
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
VERSION = re.search(r"VERSION = '([^']+)'", (ROOT / 'js/ui/device.js').read_text(encoding='utf8')).group(1)
C1, C2 = (79, 123, 255), (122, 92, 255)


def gradient(size):
    img = Image.new('RGB', (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = tuple(round(C1[i] + (C2[i] - C1[i]) * t) for i in range(3))
    return img


def glyph(size, scale):
    """Mancuerna blanca inclinada (misma figura que el logo de la app)."""
    s = 4
    big = size * s
    layer = Image.new('L', (big, big), 0)
    d = ImageDraw.Draw(layer)
    u = big * scale / 24.0
    off = (big - 24 * u) / 2
    rects = [(1.8, 9.2, 2.6, 5.6, 1.0), (4.6, 6.6, 3.4, 10.8, 1.3), (16.0, 6.6, 3.4, 10.8, 1.3), (19.6, 9.2, 2.6, 5.6, 1.0)]
    for x, y, w, h, r in rects:
        d.rounded_rectangle([off + x * u, off + y * u, off + (x + w) * u, off + (y + h) * u], radius=r * u, fill=255)
    d.rounded_rectangle([off + 7.6 * u, off + 11.0 * u, off + 16.4 * u, off + 13.0 * u], radius=1.0 * u, fill=255)
    layer = layer.rotate(35, resample=Image.BICUBIC, center=(big / 2, big / 2))
    return layer.resize((size, size), Image.LANCZOS)


def icon(size, scale, rounded):
    base = gradient(size).convert('RGBA')
    white = Image.new('RGBA', (size, size), (255, 255, 255, 255))
    base = Image.composite(white, base, glyph(size, scale))
    if rounded:
        mask = Image.new('L', (size * 4, size * 4), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1], radius=size * 4 * 0.22, fill=255)
        base.putalpha(mask.resize((size, size), Image.LANCZOS))
    return base


def build_icons():
    icon(512, 0.78, True).save(ROOT / 'icon-512.png', optimize=True)
    icon(192, 0.78, True).save(ROOT / 'icon-192.png', optimize=True)
    icon(512, 0.56, False).save(ROOT / 'icon-512-maskable.png', optimize=True)
    icon(180, 0.66, False).convert('RGB').save(ROOT / 'apple-touch-icon.png', optimize=True)
    icon(96, 0.8, True).save(ROOT / 'img/shortcut-96.png', optimize=True)


def build_manifest():
    shots = sorted((ROOT / 'img').glob('screen-*.png'))
    manifest = {
        'name': 'GymPlan',
        'short_name': 'GymPlan',
        'description': 'Planes de entrenamiento según tu objetivo, registro de cada serie, progresión automática, récords y medidas corporales.',
        'id': './',
        'start_url': './index.html',
        'scope': './',
        'display': 'standalone',
        'orientation': 'portrait',
        'background_color': '#0D0F13',
        'theme_color': '#0D0F13',
        'lang': 'es',
        'dir': 'ltr',
        'categories': ['health', 'fitness', 'sports'],
        'icons': [
            {'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
            {'src': 'icon-512-maskable.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
        'shortcuts': [{'name': 'Entrenar', 'short_name': 'Entrenar', 'url': './index.html?from=shortcut',
                       'icons': [{'src': 'img/shortcut-96.png', 'sizes': '96x96', 'type': 'image/png'}]}],
    }
    if shots:
        manifest['screenshots'] = []
        for p in shots:
            w, h = Image.open(p).size
            manifest['screenshots'].append({'src': 'img/' + p.name, 'sizes': f'{w}x{h}', 'type': 'image/png', 'form_factor': 'narrow',
                                            'label': {'screen-1-inicio.png': 'Inicio con tu próximo entrenamiento',
                                                      'screen-2-entreno.png': 'Registro de series con descanso automático',
                                                      'screen-3-progreso.png': 'Progreso y récords'}.get(p.name, 'GymPlan')})
    (ROOT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf8')


SW = """/* Service worker de GymPlan · versión {version}
   La app funciona sin conexión. Cuando se publica una versión nueva, la app la descarga en segundo plano
   y muestra "Hay una versión nueva"; al tocar Actualizar se recarga. Los datos del teléfono no se tocan.
   Este archivo lo genera tools/build.py. */
const VERSION = '{version}';
const CACHE = 'gymplan-v' + VERSION;
const SHELL = {shell};

self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, {{cache: 'reload'}})))));
}});
self.addEventListener('message', e => {{
  const d = e.data || {{}};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'GET_VERSION' && e.ports && e.ports[0]) e.ports[0].postMessage({{version: VERSION}});
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('gymplan-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (req.mode === 'navigate') {{
    e.respondWith(caches.open(CACHE).then(c => c.match('./index.html')).then(hit => hit || fetch(req)).catch(() => caches.match('./index.html')));
    return;
  }}
  e.respondWith(caches.open(CACHE).then(c => c.match(req, {{ignoreSearch: true}})).then(hit => hit || fetch(req).then(r => {{
    if (r.ok) {{ const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }}
    return r;
  }})));
}});
"""


def build_sw():
    files = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './apple-touch-icon.png', './img/shortcut-96.png']
    files += ['./' + p.relative_to(ROOT).as_posix() for p in sorted((ROOT / 'css').glob('*.css'))]
    files += ['./' + p.relative_to(ROOT).as_posix() for p in sorted((ROOT / 'js').rglob('*.js'))]
    shell = '[\n  ' + ',\n  '.join(json.dumps(f) for f in files) + '\n]'
    (ROOT / 'sw.js').write_text(SW.format(version=VERSION, shell=shell), encoding='utf8')
    return files


if __name__ == '__main__':
    (ROOT / 'img').mkdir(exist_ok=True)
    build_icons()
    build_manifest()
    files = build_sw()
    print(f'GymPlan {VERSION}: {len(files)} archivos en el service worker')
