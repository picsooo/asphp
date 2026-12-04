/* Webminds CMS — affichage des pages à blocs et des articles de blog */
(function () {
  'use strict';
  var W = window.WM, d = document;
  var me = d.currentScript && d.currentScript.src || '', BASE = me.replace(/assets\/wm-blocks\.js.*$/, '');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rich = function (s) { return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>'); };
  var img = function (v) { return !v ? '' : /^(https?:|data:|\/)/.test(v) ? v : BASE + v; };
  var html = function (h) { return String(h || '').replace(/(src|href)="(uploads\/[^"]+)"/g, function (_, a, p) { return a + '="' + BASE + p + '"'; }); };
  var link = function (u) { return !u ? '#' : /^(https?:|mailto:|tel:|#)/.test(u) ? u : u.replace(/^\//, ''); };
  var btn = function (t, u, cls) { return t ? '<a class="btn ' + (cls || '') + '" href="' + esc(link(u)) + '">' + esc(t) + '</a>' : ''; };
  var h2 = function (t) { return t ? '<h2 class="wmb-h">' + rich(t) + '</h2>' : ''; };
  var yt = function (u) { var m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : ''; };
  var R = {
    hero: function (b) { return '<section class="wmb wmb-hero">' + (b.image ? '<img src="' + esc(img(b.image)) + '" alt="">' : '') + '<div class="wmb-wrap">' + (b.surtitre ? '<span class="wmb-eye">' + esc(b.surtitre) + '</span>' : '') + '<h1>' + rich(b.titre) + '</h1>' + (b.texte ? '<p>' + esc(b.texte) + '</p>' : '') + btn(b.bouton, b.lien, 'gold') + '</div></section>'; },
    texte: function (b) { return '<section class="wmb"><div class="wmb-wrap wmb-narrow">' + h2(b.titre) + '<div class="wmb-rt">' + html(b.contenu) + '</div></div></section>'; },
    texte_image: function (b) { return '<section class="wmb"><div class="wmb-wrap wmb-ti' + (b.position === 'gauche' ? ' left' : '') + '"><div>' + (b.surtitre ? '<span class="wmb-eye">' + esc(b.surtitre) + '</span>' : '') + h2(b.titre) + '<div class="wmb-rt">' + html(b.contenu) + '</div>' + btn(b.bouton, b.lien) + '</div>' + (b.image ? '<div class="wmb-ph"><img src="' + esc(img(b.image)) + '" alt=""></div>' : '') + '</div></section>'; },
    cartes: function (b) { return '<section class="wmb"><div class="wmb-wrap">' + h2(b.titre) + (b.intro ? '<p class="wmb-intro">' + esc(b.intro) + '</p>' : '') + '<div class="wmb-cards">' + (b.cartes || []).map(function (c, i) { return '<div class="wmb-card"><span class="wmb-n">' + String(i + 1).padStart(2, '0') + '</span><h3>' + esc(c.titre) + '</h3><p>' + esc(c.texte) + '</p></div>'; }).join('') + '</div></div></section>'; },
    galerie: function (b) { return '<section class="wmb"><div class="wmb-wrap">' + h2(b.titre) + '<div class="wmb-gal">' + (b.photos || []).map(function (p) { return '<a href="#" data-lb="' + esc(img(p)) + '"><img src="' + esc(img(p)) + '" alt="" loading="lazy"></a>'; }).join('') + '</div></div></section>'; },
    chiffres: function (b) { return '<section class="wmb"><div class="wmb-wrap"><div class="wmb-stats">' + (b.items || []).map(function (c) { return '<div><b>' + esc(c.valeur) + '</b><small>' + esc(c.libelle) + '</small></div>'; }).join('') + '</div></div></section>'; },
    faq: function (b) { return '<section class="wmb"><div class="wmb-wrap wmb-narrow">' + h2(b.titre) + (b.items || []).map(function (q) { return '<details class="wmb-faq"><summary>' + esc(q.question) + '</summary><p>' + esc(q.reponse).replace(/\n/g, '<br>') + '</p></details>'; }).join('') + '</div></section>'; },
    citation: function (b) { return '<section class="wmb"><div class="wmb-wrap wmb-narrow"><blockquote class="wmb-quote">« ' + esc(b.texte) + ' »' + (b.auteur ? '<cite>— ' + esc(b.auteur) + '</cite>' : '') + '</blockquote></div></section>'; },
    video: function (b) { var id = yt(b.url); return id ? '<section class="wmb"><div class="wmb-wrap">' + h2(b.titre) + '<div class="wmb-video"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '" title="Vidéo" loading="lazy" allowfullscreen></iframe></div></div></section>' : ''; },
    cta: function (b) { return '<section class="wmb"><div class="wmb-wrap"><div class="wmb-cta"><div>' + h2(b.titre) + (b.texte ? '<p>' + esc(b.texte) + '</p>' : '') + '</div>' + btn(b.bouton, b.lien, 'gold') + '</div></div></section>'; },
    contact: function (b) {
      var tel = String(b.tel || '').replace(/\D/g, '');
      return '<section class="wmb"><div class="wmb-wrap">' + h2(b.titre) + '<div class="wmb-contact"><div>' +
        (b.tel ? '<a href="tel:+213' + tel.replace(/^0/, '') + '"><small>Téléphone</small>' + esc(b.tel) + '</a>' : '') +
        (b.email ? '<a href="mailto:' + esc(b.email) + '"><small>E-mail</small>' + esc(b.email) + '</a>' : '') +
        (b.adresse ? '<span><small>Adresse</small>' + esc(b.adresse).replace(/\n/g, '<br>') + '</span>' : '') + '</div>' +
        (b.carte && b.adresse ? '<iframe class="wmb-map" loading="lazy" src="https://maps.google.com/maps?q=' + encodeURIComponent(b.adresse) + '&output=embed" title="Carte"></iframe>' : '') + '</div></div></section>';
    }
  };
  var notFound = function (el, what) { el.innerHTML = '<section class="wmb"><div class="wmb-wrap wmb-narrow" style="text-align:center;padding:80px 0"><h1 class="wmb-h">' + what + ' introuvable</h1><p><a class="btn" href="index.html">Retour à l\'accueil</a></p></div></section>'; };

  // Page à blocs
  var pg = d.querySelector('[data-wm-blocks]');
  if (pg && W) {
    if (!W.page) notFound(pg, 'Page');
    else {
      d.title = W.page.titre + (W.c.general && W.c.general.nom ? ' — ' + W.c.general.nom : '');
      if (W.page.seo) { var m = d.querySelector('meta[name=description]'); if (m) m.content = W.page.seo; }
      var head = d.querySelector('[data-wm-page-title]');
      var blocks = W.page.blocks || [];
      if (head) { if (blocks[0] && blocks[0].t === 'hero') head.remove(); else { var h = head.querySelector('h1'); if (h) h.textContent = W.page.titre; var c = head.querySelector('[data-wm-crumb]'); if (c) c.textContent = W.page.titre; } }
      pg.innerHTML = blocks.map(function (b) { return R[b.t] ? R[b.t](b.d || {}) : ''; }).join('');
    }
  }

  // Article
  var po = d.querySelector('[data-wm-post]');
  if (po && W) {
    var p = W.post;
    if (!p) notFound(po, 'Article');
    else {
      d.title = p.titre + (W.c.general && W.c.general.nom ? ' — ' + W.c.general.nom : '');
      var dt = p.date ? new Date(p.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      po.innerHTML = '<article class="wmb"><div class="wmb-wrap wmb-narrow"><div class="wmb-meta">' + esc(dt) + (p.categorie ? ' · ' + esc(p.categorie) : '') + '</div><h1 class="wmb-h wmb-title">' + esc(p.titre) + '</h1>' +
        (p.image ? '<div class="wmb-cover"><img src="' + esc(img(p.image)) + '" alt=""></div>' : '') + '<div class="wmb-rt">' + html(p.contenu) + '</div><p style="margin-top:40px"><a class="btn ghost" href="blog.html">← Toutes les actualités</a></p></div></article>';
    }
  }

  // Liste des articles (filtre par catégorie)
  var bl = d.querySelector('[data-wm-blog]');
  if (bl && W) {
    var posts = (W.l && W.l._posts) || [], cats = [];
    posts.forEach(function (p) { if (p.categorie && cats.indexOf(p.categorie) < 0) cats.push(p.categorie); });
    var draw = function (cat) {
      var L = posts.filter(function (p) { return !cat || p.categorie === cat; });
      bl.innerHTML = (cats.length > 1 ? '<div class="filters">' + ['', ].concat(cats).map(function (c) { return '<button data-c="' + esc(c) + '" class="' + (c === (cat || '') ? 'on' : '') + '">' + (c ? esc(c) : 'Tout') + '</button>'; }).join('') + '</div>' : '') +
        (L.length ? '<div class="wmb-posts">' + L.map(function (p) {
          var dt = p.date ? new Date(p.date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
          return '<a class="wmb-post" href="article.html?a=' + encodeURIComponent(p.slug) + '">' + (p.image ? '<div class="wmb-ph"><img src="' + esc(img(p.image)) + '" alt="" loading="lazy"></div>' : '') + '<div class="wmb-pb"><span class="wmb-meta">' + esc(dt) + (p.categorie ? ' · ' + esc(p.categorie) : '') + '</span><h3>' + esc(p.titre) + '</h3><p>' + esc(p.extrait) + '</p><span class="wmb-more">Lire l\'article →</span></div></a>';
        }).join('') + '</div>' : '<p class="wmb-intro">Aucun article pour le moment.</p>');
      [].slice.call(bl.querySelectorAll('[data-c]')).forEach(function (b) { b.onclick = function () { draw(b.getAttribute('data-c')); }; });
    };
    draw('');
  }

  // Lien actif dans le menu
  var here = location.pathname.split('/').pop() || 'index.html';
  [].slice.call(d.querySelectorAll('.nav a')).forEach(function (a) {
    var h = (a.getAttribute('href') || '').split('#')[0];
    var hp = h.split('?')[0];
    if (hp === here && (h.indexOf('?') < 0 || h === here + location.search) && (a.getAttribute('href') || '').indexOf('#') < 0) a.classList.add('act');
    if (here === 'article.html' && hp === 'blog.html') a.classList.add('act');
  });
})();
