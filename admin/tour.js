/* Webminds Admin — visite guidée (écran assombri + zone éclairée + bulle d'explication). Sans dépendance. */
(function () {
  var KEY = 'wm_tour_v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var mobile = function () { return innerWidth <= 820; };

  // Étapes : go = vue à ouvrir, sel = élément(s) à éclairer (le premier visible), card = éclairer la carte qui le contient
  function steps() {
    var pageIns = Array.prototype.find.call(document.querySelectorAll('#side a[href^="#page:"]'), function (a) { return /inscription/i.test(a.textContent); });
    var L = [
      { t: 'Bienvenue dans votre espace admin 👋', x: "Cette visite rapide (2 minutes) vous montre où se trouve chaque fonction. Vous pourrez la relancer à tout moment avec le bouton « Visite guidée »." },
      { go: 'dash', sel: '#main .grid.g4', t: 'Tableau de bord', x: "Vos chiffres en un coup d'œil : nombre d'inscriptions, nouvelles cette semaine, répartition par événement, statut et établissement, et les dernières inscriptions reçues." },
      { go: 'form:inscription', sel: '#main .tabs', t: 'Inscriptions : les statuts', x: "Toutes les inscriptions du site arrivent ici. Filtrez-les par statut : Nouvelle, Confirmée, Présent(e), Annulée." },
      { go: 'form:inscription', sel: '#fq', t: 'Rechercher une personne', x: "Tapez un nom, un e-mail, un téléphone ou un numéro d'inscription. Cliquez ensuite sur une ligne pour ouvrir la fiche complète, télécharger le résumé PDF et changer le statut." },
      { go: 'form:inscription', sel: '#csv', t: 'Exporter la liste', x: "Téléchargez toutes les inscriptions dans un fichier Excel : pratique pour les badges, les attestations ou la liste de présence." },
      { go: 'coll:evenements', sel: '#add', t: 'Événements', x: "Ajoutez un congrès, une journée ou une formation. Dans la fiche : date, lieu, affiche, état des inscriptions (Ouvertes, Places limitées, Pré-inscriptions, Fermées), programme jour par jour ou en PDF, vidéos, et des questions en plus à ajouter au formulaire d'inscription. Chaque événement ouvert a automatiquement son propre lien d'inscription." },
      { go: 'coll:evenements', sel: '#its .it', t: 'Modifier, ordonner, masquer', x: "Cliquez sur un élément pour le modifier. Faites glisser la poignée ⠿ pour changer l'ordre sur le site. Un élément « Masqué » reste ici mais n'apparaît plus sur le site." },
      { go: 'coll:themes', sel: '#add', t: 'Thématiques', x: "Les thèmes du congrès : ils s'affichent sur le site et sont proposés dans le formulaire d'inscription." },
      { go: 'coll:galerie', sel: '#add', t: 'Galerie photos', x: "Ajoutez ici les photos de vos événements." },
      { go: 'coll:videos', sel: '#add', t: 'Vidéos', x: "Collez simplement un lien YouTube, Facebook ou Vimeo et rattachez la vidéo à un événement. Elle s'affiche dans la rubrique Vidéos du site." },
      { go: 'posts', sel: '#main .top .acts .btn, #side a[href="#posts"]', t: 'Actualités', x: "Publiez des articles : annonces, comptes rendus, appels à communication… Ils apparaissent dans la rubrique Actualités." },
      { go: 'pages', sel: '#main .top .acts .btn, #side a[href="#pages"]', t: 'Pages', x: "Créez des pages supplémentaires avec des blocs (texte, image, bouton…), sans toucher au code." },
      { go: 'menu', sel: '#side a[href="#menu"], #main .card', t: 'Menu du site', x: "Choisissez les liens du menu en haut du site et leur ordre." }
    ];
    if (pageIns) L.push({ go: pageIns.getAttribute('href').slice(1), sel: '#main .card', t: 'Textes des pages', x: "Dans « Contenu des pages », vous modifiez les textes de chaque page du site. Ici, la page Inscription : texte d'introduction, informations pratiques, choix du « Statut », questions en plus du formulaire et message affiché après l'inscription. N'oubliez pas de cliquer sur Enregistrer." });
    L.push({ go: 'settings', sel: '#pw0', card: true, t: 'Mot de passe', x: "Dans Réglages, vous pouvez changer votre mot de passe." });
    L.push({ sel: '#side .bot a[target]', t: 'Voir le site', x: "Ouvre votre site dans un nouvel onglet pour vérifier vos modifications." });
    L.push({ go: 'dash', t: "C'est tout ✅", x: "Chaque modification est en ligne dès que vous cliquez sur Enregistrer. Pour revoir cette visite, cliquez sur « Visite guidée ». Une question ? Contactez Webminds.", last: true });
    // On retire les étapes dont la rubrique n'existe pas sur ce site
    return L.filter(function (s) { return !s.go || s.go === 'dash' || s.go === 'settings' || $('#side a[href="#' + s.go + '"]'); });
  }

  var css = '#wt-ov{position:fixed;inset:0;z-index:9997}' +
    '#wt-hole{position:fixed;z-index:9998;border-radius:12px;box-shadow:0 0 0 200vmax rgba(8,10,18,.74);outline:2px solid rgba(255,255,255,.85);outline-offset:2px;pointer-events:none;transition:all .35s cubic-bezier(.4,0,.2,1)}' +
    '#wt-hole.c{outline:0}' +
    '#wt-tip{position:fixed;z-index:9999;width:min(360px,calc(100vw - 24px));background:#fff;color:#111827;border-radius:14px;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.35);font:15px/1.5 "Space Grotesk",system-ui,sans-serif;transition:top .35s,left .35s,opacity .2s}' +
    '#wt-tip h3{margin:0 0 6px;font-size:17px}#wt-tip p{margin:0 0 14px;color:#374151}' +
    '#wt-tip .wt-f{display:flex;align-items:center;gap:8px}#wt-tip .wt-n{font-size:12.5px;color:#6b7280;margin-right:auto}' +
    '#wt-tip button{font:inherit;font-size:14px;border-radius:9px;padding:8px 13px;cursor:pointer;border:1px solid #d1d5db;background:#fff;color:#111827}' +
    '#wt-tip button.p{background:#111827;border-color:#111827;color:#fff}#wt-tip button.s{border:0;color:#6b7280;padding:8px 4px}' +
    '#wt-tip .wt-bar{height:3px;background:#eef0f3;border-radius:3px;margin:-6px 0 14px;overflow:hidden}#wt-tip .wt-bar i{display:block;height:100%;background:#111827;transition:width .35s}' +
    '.wt-btn{display:flex;align-items:center;gap:6px}' +
    '@media(max-width:820px){#wt-tip{left:12px!important;right:12px;width:auto;bottom:calc(76px + env(safe-area-inset-bottom));top:auto!important}}';

  var st = null;
  function el(id, tag) { var e = document.getElementById(id); if (!e) { e = document.createElement(tag || 'div'); e.id = id; document.body.appendChild(e); } return e; }
  function wait(sel, ms) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function chk() {
        var loading = $('#main .empty') && /Chargement/.test($('#main .empty').textContent);
        var e = sel ? first(sel) : null;
        if ((!sel || e) && !loading) return res(e);
        if (Date.now() - t0 > ms) return res(e);
        setTimeout(chk, 80);
      })();
    });
  }
  function visible(e) { var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && getComputedStyle(e).visibility !== 'hidden'; }
  function first(sel) { var l = document.querySelectorAll(sel); for (var i = 0; i < l.length; i++) if (visible(l[i])) return l[i]; return null; }

  function place(target) {
    var hole = el('wt-hole'), tip = el('wt-tip');
    if (!target) {
      hole.className = 'c'; hole.style.cssText = 'left:50%;top:50%;width:0;height:0';
      if (!mobile()) { tip.style.left = (innerWidth - tip.offsetWidth) / 2 + 'px'; tip.style.top = Math.max(16, (innerHeight - tip.offsetHeight) / 2) + 'px'; }
      return;
    }
    var r = target.getBoundingClientRect(), p = 6;
    hole.className = '';
    hole.style.cssText = 'left:' + (r.left - p) + 'px;top:' + (r.top - p) + 'px;width:' + (r.width + 2 * p) + 'px;height:' + (r.height + 2 * p) + 'px';
    if (mobile()) return;
    var tw = tip.offsetWidth, th = tip.offsetHeight, x, y;
    if (innerHeight - r.bottom > th + 24) { y = r.bottom + 16; x = r.left; }
    else if (r.top > th + 24) { y = r.top - th - 16; x = r.left; }
    else if (innerWidth - r.right > tw + 24) { x = r.right + 16; y = r.top; }
    else { x = r.left - tw - 16; y = r.top; }
    tip.style.left = Math.min(Math.max(12, x), innerWidth - tw - 12) + 'px';
    tip.style.top = Math.min(Math.max(12, y), innerHeight - th - 12) + 'px';
  }

  async function show(i) {
    if (!st) return;
    var S = st.steps, s = S[i]; st.i = i; st.target = null;
    var tip = el('wt-tip');
    tip.style.opacity = '.0';
    if (s.go && location.hash.slice(1) !== s.go && !(s.go === 'dash' && !location.hash)) location.hash = s.go;
    var t = s.sel ? await wait(s.sel, 4000) : (await wait(null, 4000), null);
    if (!st || st.i !== i) return;
    if (t && s.card && t.closest('.card')) t = t.closest('.card');
    if (t) { t.scrollIntoView({ block: 'center', behavior: 'instant' }); }
    st.target = t;
    tip.innerHTML = '<div class="wt-bar"><i style="width:' + Math.round((i + 1) / S.length * 100) + '%"></i></div><h3></h3><p></p><div class="wt-f"><span class="wt-n">' + (i + 1) + ' / ' + S.length + '</span>' +
      (s.last ? '' : '<button class="s" data-a="x">Passer</button>') + (i ? '<button data-a="b">←</button>' : '') + '<button class="p" data-a="n">' + (s.last ? 'Terminer' : i ? 'Suivant →' : 'Commencer →') + '</button></div>';
    tip.querySelector('h3').textContent = s.t; tip.querySelector('p').textContent = s.x;
    place(t);
    tip.style.opacity = '1';
    var nb = tip.querySelector('[data-a="n"]'); if (nb) nb.focus({ preventScroll: true });
  }
  function next() { if (st.i < st.steps.length - 1) show(st.i + 1); else end(); }
  function prev() { if (st.i > 0) show(st.i - 1); }
  function end() {
    st = null; try { localStorage.setItem(KEY, '1'); } catch (e) {}
    ['wt-ov', 'wt-hole', 'wt-tip'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    removeEventListener('keydown', key, true);
  }
  function key(e) {
    if (!st) return;
    if (e.key === 'Escape') { e.preventDefault(); end(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  }
  function start() {
    if (st || !$('#side')) return;
    var sd = $('#side'); if (sd) sd.classList.remove('on');
    el('wt-css', 'style').textContent = css;
    st = { i: 0, steps: steps() };
    el('wt-ov'); el('wt-hole'); var tip = el('wt-tip');
    tip.onclick = function (e) { var a = e.target.closest('[data-a]'); if (!a) return; var k = a.dataset.a; if (k === 'n') next(); else if (k === 'b') prev(); else end(); };
    addEventListener('keydown', key, true);
    show(0);
  }
  window.wmTour = start;
  var re = function () { if (st) place(st.target && document.contains(st.target) ? st.target : null); };
  addEventListener('resize', re); addEventListener('scroll', re, true);

  // Bouton « Visite guidée » (barre latérale + tableau de bord) et lancement automatique à la 1re connexion
  new MutationObserver(function () {
    var bot = $('#side .bot');
    if (bot && !$('#wt-side')) { var a = document.createElement('a'); a.href = '#'; a.id = 'wt-side'; a.textContent = '❓ Visite guidée'; a.onclick = function (e) { e.preventDefault(); start(); }; bot.insertBefore(a, bot.firstChild); }
    var acts = $('#main .top .acts');
    if (acts && (!location.hash || location.hash === '#dash') && !$('#wt-dash') && $('#main .kpi')) { var b = document.createElement('button'); b.className = 'btn ghost wt-btn'; b.id = 'wt-dash'; b.textContent = '❓ Visite guidée'; b.onclick = start; acts.insertBefore(b, acts.firstChild); }
    var seen = true; try { seen = !!localStorage.getItem(KEY); } catch (e) {}
    if (!seen && !st && $('#main .kpi')) { try { localStorage.setItem(KEY, '1'); } catch (e) {} setTimeout(start, 700); }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
