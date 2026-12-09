/* Webminds Admin — affichage des contenus gérés depuis l'admin (générique).
   Attributs : data-wm="sec.champ" (texte) · data-wm-rich (texte + *italique*) · data-wm-lines (une ligne par <span>)
   data-wm-attr="href:{{contact.tel|tel}};src:{{hero.image|img}}" · data-wm-list="rubrique|sec.champ" + <template>
   data-wm-where="statut=avenir&can_register" · data-wm-limit · data-wm-repeat · data-wm-if / data-wm-ifnot="@champ[=valeur]" */
(function () {
  'use strict';
  var W = window.WM;
  if (!W) return;
  var me = document.currentScript && document.currentScript.src || '';
  var BASE = me.replace(/assets\/wm\.js.*$/, '');
  W.c._set = W.set || {};
  if (W.set && W.set.maquette === false) {
    document.documentElement.classList.add('wm-live');
    var st = document.createElement('style');
    st.textContent = '.wm-live .wm:after{display:none!important}';
    document.head.appendChild(st);
  }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var rich = function (s) { return esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>'); };
  function get(path, item) {
    if (path === '@') return item;
    var o, parts;
    if (path.charAt(0) === '@') { o = item; parts = path.slice(1).split('.'); }
    else { o = W.c; parts = path.split('.'); }
    for (var i = 0; i < parts.length && o != null; i++) o = o[parts[i]];
    return o;
  }
  var F = {
    img: function (v) { return !v ? '' : /^(https?:|data:|\/)/.test(v) ? v : BASE + v; },
    tel: function (v) { var d = String(v || '').replace(/\D/g, ''); return 'tel:' + (d.charAt(0) === '0' ? '+213' + d.slice(1) : '+' + d); },
    mail: function (v) { return 'mailto:' + (v || ''); },
    url: function (v) { return encodeURIComponent(v || ''); }
  };
  function interp(tpl, item) {
    return tpl.replace(/\{\{\s*([^}|\s]+)\s*(?:\|\s*(\w+))?\s*\}\}/g, function (_, p, f) { var v = get(p, item); return f && F[f] ? F[f](v) : (v == null ? '' : v); });
  }
  function test(expr, item) {
    return expr.split('&').every(function (e) {
      var m = e.split('='), v = get(m[0].trim(), item);
      return m.length > 1 ? String(v) === m[1].trim() : !!(Array.isArray(v) ? v.length : v);
    });
  }
  function bind(el, item) {
    var a;
    if ((a = el.getAttribute('data-wm-if')) && !test(a, item)) { el.remove(); return false; }
    if ((a = el.getAttribute('data-wm-ifnot')) && test(a, item)) { el.remove(); return false; }
    if (a && el.hasAttribute('hidden')) el.removeAttribute('hidden');
    if ((a = el.getAttribute('data-wm')) != null) { var v = get(a, item); if (v != null) el.textContent = v; }
    if ((a = el.getAttribute('data-wm-rich')) != null) { var r = get(a, item); if (r != null) el.innerHTML = rich(r); }
    if ((a = el.getAttribute('data-wm-lines')) != null) {
      var l = get(a, item);
      if (l != null) el.innerHTML = String(l).split('\n').filter(function (x) { return x.trim(); }).map(function (x) { return '<span><i>' + rich(x) + '</i></span>'; }).join('');
    }
    if ((a = el.getAttribute('data-wm-attr'))) a.split(';').forEach(function (pair) {
      var i = pair.indexOf(':'); if (i < 1) return;
      el.setAttribute(pair.slice(0, i).trim(), interp(pair.slice(i + 1), item));
    });
    return true;
  }
  function list(el, item) {
    var src = el.getAttribute('data-wm-list'), tpl = el.querySelector(':scope > template');
    if (!tpl) return;
    var arr = src.indexOf('.') > -1 || src.charAt(0) === '@' ? get(src, item) : (W.l || {})[src];
    if (!Array.isArray(arr)) return;
    var where = el.getAttribute('data-wm-where');
    if (where) arr = arr.filter(function (it) { return test(where.replace(/(^|&)(?!@)/g, '$1@'), it); });
    var lim = +el.getAttribute('data-wm-limit'); if (lim) arr = arr.slice(0, lim);
    var rep = +el.getAttribute('data-wm-repeat') || 1;
    [].slice.call(el.childNodes).forEach(function (n) { if (n !== tpl && !(n.nodeType === 1 && n.hasAttribute('data-wm-keep'))) el.removeChild(n); });
    for (var r = 0; r < rep; r++) arr.forEach(function (it, idx) {
      var frag = tpl.content.cloneNode(true);
      var ctx = (it && typeof it === 'object') ? Object.assign({ _i: idx + 1, _n: String(idx + 1).padStart(2, '0') }, it) : it;
      [].slice.call(frag.children).forEach(function (c) { walk(c, ctx); });
      el.appendChild(frag);
    });
  }
  function walk(el, item) {
    if (el.tagName === 'TEMPLATE') return;
    if (el.hasAttribute('data-wm-list')) { if (bind(el, item)) list(el, item); return; }
    if (!bind(el, item)) return;
    [].slice.call(el.children).forEach(function (c) { walk(c, item); });
  }
  [].slice.call(document.querySelectorAll('[data-wm-demo]')).forEach(function (e) { e.remove(); });
  walk(document.documentElement, null);
  document.dispatchEvent(new CustomEvent('wm:ready'));
})();
