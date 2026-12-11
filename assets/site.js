/* ASPHP — interactions du site (remplace app.js) */
(function () {
  'use strict';
  var d = document, W = window.WM || null;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var me = d.currentScript && d.currentScript.src || '', BASE = me.replace(/assets\/site\.js.*$/, '');

  // En-tête et menu mobile
  var hdr = $('.site-header');
  var onScroll = function () { hdr && hdr.classList.toggle('scrolled', scrollY > 30); };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var burger = $('.burger');
  if (burger) burger.addEventListener('click', function () { d.body.classList.toggle('nav-open'); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { d.body.classList.remove('nav-open'); }); });

  // Apparition au défilement + compteurs
  var count = function (el) {
    var to = parseFloat(el.getAttribute('data-count')) || 0, suf = el.getAttribute('data-suf') || '', dec = to % 1 ? 1 : 0, t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / 1600), v = to * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec).replace('.', ',') + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        $$('[data-count]', e.target).concat(e.target.hasAttribute('data-count') ? [e.target] : []).forEach(count);
        io.unobserve(e.target);
      });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });
  } else $$('.rv').forEach(function (el) { el.classList.add('in'); });

  // Compte à rebours
  var cd = $('.cd');
  if (cd) {
    var target = new Date(cd.getAttribute('data-cd-target') || '2026-12-24T08:30:00+01:00').getTime();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var tick = function () {
      var s = Math.max(0, Math.floor((target - Date.now()) / 1000));
      var v = { j: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
      $$('[data-cd]', cd).forEach(function (b) { b.textContent = pad(v[b.getAttribute('data-cd')]); });
    };
    tick(); setInterval(tick, 1000);
  }

  // Filtres de la page Événements
  $$('.filters button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.filters button').forEach(function (x) { x.classList.toggle('on', x === b); });
      var f = b.getAttribute('data-f');
      $$('[data-cat]').forEach(function (c) { c.style.display = f === 'all' || (' ' + c.getAttribute('data-cat') + ' ').indexOf(' ' + f + ' ') > -1 ? '' : 'none'; });
    });
  });

  // Visionneuse photos
  var lb = $('.lightbox');
  if (lb) {
    d.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lb]');
      if (!a) return;
      e.preventDefault();
      $('img', lb).src = a.getAttribute('data-lb');
      $('.lb-cap', lb).textContent = a.getAttribute('data-cap') || '';
      lb.classList.add('open');
    });
    lb.addEventListener('click', function () { lb.classList.remove('open'); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('open'); });
  }

  // Aucune inscription ouverte : on retire les boutons « S'inscrire »
  var EVL = (W && W.l && W.l.evenements) || null;
  var OPEN = !EVL || EVL.some(function (e) { return e.can_register; });
  if (!OPEN) {
    $$('a[href*="inscription.html"]').forEach(function (a) {
      if (a.classList.contains('btn') || a.closest('.nav') || (a.closest('footer') && /[?&]ev=/.test(a.getAttribute('href')))) a.style.display = 'none';
    });
  }

  // Formulaire d'inscription en 4 étapes
  var form = $('#reg');
  if (!form) return;
  if (!OPEN) {
    var ip = (W && W.c && W.c.inscription_page) || {};
    var esc0 = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var box = d.createElement('div');
    box.className = 'reg-ok reg-closed';
    box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/></svg>' +
      '<h3>' + esc0(ip.ferme_titre || 'Inscriptions clôturées') + '</h3>' +
      '<p style="color:var(--mute);margin-top:14px">' + esc0(ip.ferme_texte || 'Les inscriptions sont actuellement clôturées. Suivez nos prochains événements sur cette page.').replace(/\n/g, '<br>') + '</p>' +
      '<a href="evenements.html" class="btn" style="margin-top:24px">Voir les événements</a>';
    form.hidden = true;
    var stp = $('.stepper'); if (stp) stp.style.display = 'none';
    form.parentNode.insertBefore(box, form);
    return;
  }
  var steps = $$('.step', form), lis = $$('.stepper li'), cur = 0;
  var ev = new URLSearchParams(location.search).get('ev');
  if (ev) { var r = $('[name=ev][value="' + ev + '"]', form); if (r) r.checked = true; }
  var show = function (i) {
    cur = i;
    steps.forEach(function (s, k) { s.hidden = k !== i; });
    lis.forEach(function (l, k) { l.classList.toggle('on', k <= i); });
    if (i === steps.length - 1) recap();
    var top = form.getBoundingClientRect().top + scrollY - 120;
    if (scrollY > top) scrollTo({ top: top, behavior: 'smooth' });
  };
  var valid = function (step) {
    var ok = true;
    $$('.field,.choices,.check', step).forEach(function (w) { w.classList.remove('err'); });
    if (step === steps[0] && !$('[name=ev]:checked', form)) { var ch = $('.choices', step); if (ch) ch.classList.add('err'); return false; }
    $$('[required]', step).forEach(function (inp) {
      if (inp.closest('[hidden]')) return;
      var good = inp.type === 'radio' ? !!$('[name="' + inp.name + '"]:checked', form) : inp.type === 'checkbox' ? inp.checked : inp.checkValidity() && inp.value.trim() !== '';
      if (inp.name === 'tel' && good) good = /^\+?[0-9 .\-]{8,20}$/.test(inp.value.trim());
      if (!good) { ok = false; var w = inp.closest('.field,.choices,.check'); if (w) w.classList.add('err'); }
    });
    return ok;
  };
  $$('[data-next]', form).forEach(function (b) { b.addEventListener('click', function () { if (valid(steps[cur])) show(cur + 1); }); });
  $$('[data-prev]', form).forEach(function (b) { b.addEventListener('click', function () { show(cur - 1); }); });
  var abs = $('.abstract', form), titre = $('[name=titre]', form);
  var syncType = function () {
    var com = ($('[name=type]:checked', form) || {}).value === 'communicant';
    if (abs) abs.hidden = !com;
    if (titre) titre.required = com;
  };
  $$('[name=type]', form).forEach(function (r) { r.addEventListener('change', syncType); }); syncType();

  // Dépôt du résumé (PDF / Word)
  var drop = $('.drop', form), file = null;
  if (drop) {
    var fi = d.createElement('input');
    fi.type = 'file'; fi.name = 'abstract'; fi.accept = '.pdf,.doc,.docx'; fi.hidden = true;
    drop.after(fi);
    var label = drop.innerHTML;
    var pick = function (f) {
      if (!f) return;
      if (!/\.(pdf|docx?)$/i.test(f.name)) { alert('Format accepté : PDF ou Word'); return; }
      if (f.size > 5 * 1048576) { alert('Fichier trop lourd (5 Mo max)'); return; }
      file = f; drop.innerHTML = '<b>' + f.name.replace(/[<>&]/g, '') + '</b> — <u>changer</u>';
    };
    drop.style.cursor = 'pointer';
    drop.addEventListener('click', function () { fi.click(); });
    fi.addEventListener('change', function () { pick(fi.files[0]); });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); pick(e.dataTransfer.files[0]); });
    form.addEventListener('reset', function () { file = null; drop.innerHTML = label; });
  }

  // Questions en plus (réglées dans l'admin : page Inscription + fiche de l'événement)
  var xbox = $('.wm-extra', form), xq = [];
  var escH = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function extraQs() {
    var rows = [].concat((W && W.c && W.c.inscription_page && W.c.inscription_page.questions) || []);
    var e = $('[name=ev]:checked', form), id = e ? e.value : '';
    ((W && W.l && W.l.evenements) || []).forEach(function (it) { if (it.id === id) rows = rows.concat(it.questions || []); });
    return rows.filter(function (r) { return r && String(r.q || '').trim(); }).map(function (r) {
      var ch = String(r.choix || '').split(';').map(function (x) { return x.trim(); }).filter(Boolean), t = String(r.t || '').trim();
      if (ch.length && t !== 'choix' && t !== 'oui' && t !== 'long' && t !== 'nombre' && t !== 'date') t = 'choix';
      return { q: String(r.q).trim(), t: t || 'texte', req: String(r.req || '').trim().toLowerCase() === 'oui', choix: ch };
    });
  }
  function drawExtra() {
    if (!xbox) return;
    var old = {}; $$('[data-q]', xbox).forEach(function (i) { old[i.getAttribute('data-q')] = i.value; });
    xq = extraQs();
    xbox.style.display = xq.length ? '' : 'none';
    xbox.innerHTML = xq.map(function (q, i) {
      var n = 'x_' + i, rq = q.req ? ' required' : '', lab = '<label>' + escH(q.q) + (q.req ? ' *' : '') + '</label>', a = ' name="' + n + '" data-q="' + escH(q.q) + '"' + rq;
      var inp = q.t === 'long' ? '<textarea' + a + ' rows="3"></textarea>'
        : q.t === 'choix' ? '<select' + a + '><option value="">Sélectionner</option>' + q.choix.map(function (c) { return '<option>' + escH(c) + '</option>'; }).join('') + '</select>'
        : q.t === 'oui' ? '<select' + a + '><option value="">Sélectionner</option><option>Oui</option><option>Non</option></select>'
        : '<input' + a + ' type="' + (q.t === 'nombre' ? 'number' : q.t === 'date' ? 'date' : 'text') + '">';
      return '<div class="field' + (q.t === 'long' ? ' full' : '') + '">' + lab + inp + '</div>';
    }).join('');
    $$('[data-q]', xbox).forEach(function (i) { var v = old[i.getAttribute('data-q')]; if (v != null) i.value = v; });
  }
  $$('[name=ev]', form).forEach(function (r) { r.addEventListener('change', drawExtra); }); drawExtra();

  var val = function (n) { var e = form.elements[n]; return e ? (e.value || '').trim() : ''; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function recap() {
    var e = $('[name=ev]:checked', form), t = ($('[name=type]:checked', form) || {}).value;
    var rows = [['Événement', e ? e.getAttribute('data-label') : '—'], ['Participant', val('prenom') + ' ' + val('nom')], ['Contact', val('email') + ' · ' + val('tel')],
      ['Statut', val('statut') + (val('spec') ? ' — ' + val('spec') : '')], ['Établissement', val('etab')],
      ['Participation', t === 'communicant' ? 'Communicant' + (file ? ' (résumé joint)' : '') : 'Auditeur']];
    if (t === 'communicant') rows.push(['Communication', val('titre') + ' · ' + val('fmt')]);
    xq.forEach(function (q, i) { var v = val('x_' + i); if (v) rows.push([q.q, v]); });
    $('.recap', form).innerHTML = rows.map(function (r) { return '<div><span>' + r[0] + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('');
  }

  var sending = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending || !valid(steps[cur])) return;
    var btn = $('[type=submit]', form), txt = btn.innerHTML;
    var done = function (ref) {
      form.hidden = true;
      var lst = $('.stepper'); if (lst) lst.hidden = true;
      var ok = $('.reg-ok'); ok.hidden = false;
      $('.ok-num', ok).textContent = 'N° ' + ref;
      scrollTo({ top: ok.getBoundingClientRect().top + scrollY - 140, behavior: 'smooth' });
    };
    if (!W || !W.api) { done('ASPHP-26-' + Math.floor(1000 + Math.random() * 9000)); return; }
    sending = true; btn.disabled = true; btn.textContent = 'Envoi en cours…';
    var fd = new FormData();
    fd.append('_form', 'inscription');
    ['ev', 'nom', 'prenom', 'email', 'tel', 'statut', 'spec', 'etab', 'type', 'titre', 'theme', 'fmt'].forEach(function (n) {
      var el = n === 'ev' || n === 'type' ? $('[name=' + n + ']:checked', form) : form.elements[n];
      if (/^(titre|theme|fmt)$/.test(n) && ($('[name=type]:checked', form) || {}).value !== 'communicant') return;
      fd.append(n, el ? el.value : '');
    });
    xq.forEach(function (q, i) { fd.append('x_' + i, val('x_' + i)); });
    if (file && ($('[name=type]:checked', form) || {}).value === 'communicant') fd.append('abstract', file);
    fetch((/(^|\.)asphp-constantine\.asso\.dz$|^asphp\.vercel\.app$/.test(location.hostname) ? 'https://demo.webminds.dz/asphp/' : BASE) + 'wm-api/submit.php', { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (r) { if (!r.ok) throw new Error(r.error || 'Erreur'); done(r.ref); })
      .catch(function (err) { alert(err.message && err.message !== 'Failed to fetch' ? err.message : 'Envoi impossible, vérifiez votre connexion et réessayez.'); btn.disabled = false; btn.innerHTML = txt; sending = false; });
  });
})();

/* Vidéos : lecteur en fenêtre + filtre par événement (?ev=) */
(function () {
  function init() {
    var m = document.querySelector('.vmodal'); if (!m) return;
    var box = m.querySelector('.vbox'), fr = m.querySelector('iframe'), cap = m.querySelector('.vcap');
    function close() { m.classList.remove('open'); fr.src = 'about:blank'; document.body.style.overflow = ''; }
    document.addEventListener('click', function (e) {
      var c = e.target.closest('.vcard'); if (!c) return;
      var src = c.getAttribute('data-vsrc'); if (!/^https:\/\/(www\.youtube-nocookie\.com|www\.facebook\.com|player\.vimeo\.com)\//.test(src)) return;
      box.classList.toggle('fb', c.getAttribute('data-kind') === 'facebook');
      fr.src = src; cap.textContent = c.getAttribute('data-vcap') || '';
      m.classList.add('open'); document.body.style.overflow = 'hidden';
    });
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.vclose')) close(); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('open')) close(); });
    var ev = new URLSearchParams(location.search).get('ev');
    if (ev) {
      var cards = [].slice.call(document.querySelectorAll('.vcard')), name = '';
      cards.forEach(function (c) { if (c.getAttribute('data-ev') === ev) name = c.getAttribute('data-evname'); else c.style.display = 'none'; });
      if (name) { var f = document.querySelector('.vfilter'); f.hidden = false; f.querySelector('.vf-name').textContent = name; }
      else cards.forEach(function (c) { c.style.display = ''; });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* Programme : filtre par événement (?ev=) */
(function () {
  function init() {
    var list = document.querySelector('.prog-list'); if (!list) return;
    var ev = new URLSearchParams(location.search).get('ev'); if (!ev) return;
    var cards = [].slice.call(list.querySelectorAll('.prog')), name = '';
    cards.forEach(function (c) { if (c.getAttribute('data-ev') === ev) name = c.getAttribute('data-evname'); });
    if (!name) return;
    cards.forEach(function (c) { if (c.getAttribute('data-ev') !== ev) c.style.display = 'none'; });
    var f = document.querySelector('.vfilter'); f.hidden = false; f.querySelector('.vf-name').textContent = name;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
