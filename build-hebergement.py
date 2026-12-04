#!/usr/bin/env python3
"""Prépare le site final (version 2) pour un hébergement PHP : pages à la racine + admin + API.
Usage : python3 build-hebergement.py  -> crée dist/ et asphp-site.zip"""
import os, shutil, zipfile
ROOT = os.path.dirname(os.path.abspath(__file__)); DIST = os.path.join(ROOT, 'dist')
shutil.rmtree(DIST, ignore_errors=True); os.makedirs(DIST)
for f in os.listdir(os.path.join(ROOT, 'v2')):
    src = os.path.join(ROOT, 'v2', f)
    if f.endswith('.html'):
        open(os.path.join(DIST, f), 'w').write(open(src).read().replace('../', ''))
    else: shutil.copy(src, DIST)
for d in ['img', 'admin', 'uploads']: shutil.copytree(os.path.join(ROOT, d), os.path.join(DIST, d))
os.makedirs(os.path.join(DIST, 'assets'))
for f in ['wm.js', 'wm-blocks.js', 'wm-blocks.css', 'site.js', 'protect.js']: shutil.copy(os.path.join(ROOT, 'assets', f), os.path.join(DIST, 'assets'))
shutil.copytree(os.path.join(ROOT, 'wm-api'), os.path.join(DIST, 'wm-api'), ignore=lambda d, n: [x for x in n if x.startswith('.ht.') or x.startswith('rl_') or x == 'files'])
sc = os.path.join(DIST, 'wm-api', 'schema.json'); txt = open(sc).read().replace('"../v2/index.html"', '"../index.html"'); open(sc, 'w').write(txt)
z = os.path.join(ROOT, 'asphp-site.zip')
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
    for b, _, fs in os.walk(DIST):
        for f in fs: p = os.path.join(b, f); zf.write(p, os.path.relpath(p, DIST))
print('OK', z)
