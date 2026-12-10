/* Webminds Admin — interface générique pilotée par wm-api/schema.json */
(() => {
'use strict';
const API = '../wm-api/admin.php';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const img = k => !k ? '' : /^(https?:|data:)/.test(k) ? k : '../' + k;
const dt = t => new Date(t * 1000).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const I = {
  play: '<rect x="2.5" y="5" width="15" height="14" rx="2"/><path d="M17.5 10l4-2.5v9l-4-2.5"/>',
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.6c2 .8 3.2 2.6 3.5 5.4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>', page: '<path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.8 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.8-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3.2 14H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.2V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.8 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.8 10H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>', dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/>', file: '<path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v6h6"/>'
};
I.blog = '<path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/>'; I.menu2 = '<path d="M4 6h16M4 12h10M4 18h7"/>'; I.layers = '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>';
const ic = n => `<svg class="i" viewBox="0 0 24 24">${I[n] || I.page}</svg>`;

async function api(a, data, q = '') {
  const o = { method: data ? 'POST' : 'GET', headers: { 'X-WM': '1' }, credentials: 'same-origin' };
  if (data instanceof FormData) o.body = data; else if (data) { o.body = JSON.stringify(data); o.headers['Content-Type'] = 'application/json'; }
  let r, j;
  try { r = await fetch(`${API}?a=${a}${q}`, o); } catch (e) { throw new Error('Connexion impossible au serveur'); }
  try { j = await r.json(); } catch (e) { throw new Error('Réponse invalide du serveur'); }
  if (r.status === 401 && a !== 'login') { S.user = null; render(); throw new Error('Session expirée, reconnectez-vous'); }
  if (!j.ok) throw new Error(j.error || 'Erreur');
  return j;
}
let tt;
const toast = (m, err) => { const t = $('#toast'); t.textContent = m; t.className = 'on' + (err ? ' err' : ''); clearTimeout(tt); tt = setTimeout(() => t.className = '', 2800); };
const run = async (fn, ok) => { try { const r = await fn(); if (ok) toast(ok); return r; } catch (e) { toast(e.message, 1); e.shown = 1; throw e; } };
const upload = async f => { const fd = new FormData(); fd.append('f', f); return (await api('upload', fd)).path; };

const ytThumb = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/); return m ? `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg` : ''; };
const S = { user: null, schema: null, view: 'dash', maquette: true, refs: {} };

// ------------------------------------------------------------------ Structure
function render() {
  if (!S.user) return renderLogin();
  const sc = S.schema;
  const nav = [['dash', 'Tableau de bord', 'dash']];
  Object.entries(sc.forms).forEach(([k, f]) => nav.push(['form:' + k, f.label, f.icon || 'users']));
  const colls = Object.entries(sc.collections).map(([k, c]) => ['coll:' + k, c.label, c.icon || 'page']);
  const pages = sc.pages.map((p, i) => ['page:' + i, p.label, 'page']);
  const a = ([k, l, i]) => `<a href="#${k}" class="${S.view === k ? 'on' : ''}">${ic(i)}${esc(l)}</a>`;
  $('#app').innerHTML = `<div class="shell"><aside class="side" id="side"><div class="logo">${esc(sc.site)}<small>Administration</small></div>
   <nav>${nav.map(a).join('')}${sc.cms ? `<div class="grp">Webminds CMS</div>${sc.cms.pages ? a(['pages', 'Pages', 'layers']) : ''}${sc.cms.blog ? a(['posts', sc.cms.blog_label || 'Articles', 'blog']) : ''}${sc.cms.menu ? a(['menu', 'Menu du site', 'menu2']) : ''}` : ''}<div class="grp">Rubriques</div>${colls.map(a).join('')}<div class="grp">Contenu des pages</div>${pages.map(a).join('')}<div class="grp">Compte</div>${a(['settings', 'Réglages', 'set'])}</nav>
   <div class="bot"><a href="${esc(sc.site_url || '../index.html')}" target="_blank">Voir le site ↗</a><a href="#" id="logout">Déconnexion (${esc(S.user)})</a></div></aside>
   <main class="main" id="main"><div class="empty">Chargement…</div></main>
   <nav class="tabbar">${tabs().map(([k, l, i]) => `<a href="#${k}" class="${S.view === k ? 'on' : ''}">${ic(i)}<span>${esc(l)}</span></a>`).join('')}<a href="#" id="tbmore">${ic('menu')}<span>Plus</span></a></nav></div>`;
  $('#tbmore').onclick = e => { e.preventDefault(); e.stopPropagation(); $('#side').classList.add('on'); };
  $('#logout').onclick = async e => { e.preventDefault(); await api('logout', {}); S.user = null; render(); };
  const [v, arg] = S.view.split(':');
  (VIEWS[v] || VIEWS.dash)(arg).catch(e => { $('#main').innerHTML = `<div class="err-box">${esc(e.message)}</div>`; });
}
const head = (t, act = '') => `<div class="top"><button class="btn ghost sm burger" aria-label="Menu" onclick="document.getElementById('side').classList.toggle('on')">${ic('menu')}</button><h1>${t}</h1>${act ? `<div class="acts">${act}</div>` : ''}</div>`;
const short = l => String(l).split(/[\s&,]/)[0];
function tabs() {
  const sc = S.schema, t = [['dash', 'Accueil', 'dash']];
  const f = Object.entries(sc.forms)[0]; if (f) t.push(['form:' + f[0], short(f[1].label), f[1].icon || 'users']);
  const c = Object.entries(sc.collections)[0]; if (c) t.push(['coll:' + c[0], short(c[1].label), c[1].icon || 'page']);
  if (sc.cms && sc.cms.blog) t.push(['posts', short(sc.cms.blog_label || 'Articles'), 'blog']);
  else if (sc.cms && sc.cms.pages) t.push(['pages', 'Pages', 'layers']);
  return t.slice(0, 4);
}
addEventListener('hashchange', () => { S.view = location.hash.slice(1) || 'dash'; render(); });
document.addEventListener('click', e => { const s = $('#side'); if (s && s.classList.contains('on') && !s.contains(e.target) && !e.target.closest('.burger')) s.classList.remove('on'); });

function renderLogin() {
  $('#app').innerHTML = `<div class="login"><form id="lf"><div class="logo">Administration</div><p>Connectez-vous pour gérer votre site</p><div id="lerr"></div>
  <label class="f"><span>Identifiant</span><input class="inp" name="user" autocomplete="username" required></label>
  <label class="f" style="margin-top:12px"><span>Mot de passe</span><input class="inp" name="pass" type="password" autocomplete="current-password" required></label>
  <button class="btn" style="width:100%;justify-content:center;margin-top:18px">Se connecter</button></form></div>`;
  $('#lf').onsubmit = async e => {
    e.preventDefault();
    try { await api('login', { user: e.target.user.value, pass: e.target.pass.value }); await boot(); }
    catch (err) { $('#lerr').innerHTML = `<div class="err-box">${esc(err.message)}</div>`; }
  };
}
function drawer(title, body, actions = '') {
  const d = document.createElement('div');
  d.className = 'drawer';
  d.innerHTML = `<div class="bg"></div><div class="pn"><div class="ph"><h2>${title}</h2>${actions ? `<div class="dacts">${actions}</div>` : ''}<button class="x" data-close aria-label="Fermer">${ic('x')}</button></div><div class="pb${actions ? ' hasacts' : ''}">${body}</div></div>`;
  document.body.appendChild(d); document.body.style.overflow = 'hidden';
  d.close = () => { d.remove(); document.body.style.overflow = ''; };
  $('.bg', d).onclick = d.close; $('[data-close]', d).onclick = d.close;
  return d;
}

// ------------------------------------------------------------------ Champs générés depuis le schéma
async function loadRefs(fields) {
  if (fields.some(f => f.type === 'link') && !S.cmsPages && S.schema.cms) await loadCmsPages();
  for (const f of fields) if (f.type === 'ref' && !S.refs[f.coll]) S.refs[f.coll] = (await api('items', null, `&c=${f.coll}`)).items;
}
const refLabel = (coll, id) => { const c = S.schema.collections[coll]; const it = (S.refs[coll] || []).find(x => x.id === id); return it ? it[c.title] : id; };
function fieldHTML(f, v) {
  const t = f.type || 'text', hint = f.hint ? `<div class="rich-hint">${esc(f.hint)}</div>` : '';
  const lab = `<span>${esc(f.label)}${f.required ? ' *' : ''}</span>`;
  const wide = ['textarea', 'rich', 'list', 'rows', 'images', 'image', 'pdf'].includes(t) ? ' full' : '';
  let inner;
  switch (t) {
    case 'textarea': inner = `<textarea data-in>${esc(v)}</textarea>`; break;
    case 'rich': inner = `<textarea data-in style="min-height:70px">${esc(v)}</textarea><div class="rich-hint">Astuce : *mot* s'affiche en italique de couleur. Un retour à la ligne = une nouvelle ligne.</div>`; break;
    case 'number': inner = `<input class="inp" type="number" step="any" data-in value="${esc(v ?? '')}">`; break;
    case 'date': inner = `<input class="inp" type="date" data-in value="${esc(v)}">`; break;
    case 'datetime': inner = `<input class="inp" type="datetime-local" data-in value="${esc(v)}">`; break;
    case 'bool': return `<label class="f${wide}" data-f="${f.k}"><span class="chk"><input type="checkbox" data-in ${v ? 'checked' : ''}> ${esc(f.label)}</span>${hint}</label>`;
    case 'html': v = String(v || '').replace(/src="(uploads\/)/g, 'src="../$1'); inner = `<div class="rte" data-rte><div class="rte-bar">${RTE.map(([c, l, t]) => `<button type="button" data-cmd="${c}" title="${t}">${l}</button>`).join('')}</div><div class="rte-ed" contenteditable="true">${v || ''}</div></div>`; break;
    case 'link': inner = linkHTML(v); break;
    case 'pdf': inner = `<div class="pdfw" data-pdf="${esc(v || '')}"></div>`; break;
    case 'select': inner = `<select data-in>${f.options.map(o => { const [k, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`; break;
    case 'ref': inner = `<select data-in><option value="">—</option>${(S.refs[f.coll] || []).map(it => `<option value="${esc(it.id)}" ${v === it.id ? 'selected' : ''}>${esc(it[S.schema.collections[f.coll].title])}</option>`).join('')}</select>`; break;
    case 'image': inner = `<div class="imgs" data-img="${esc(v || '')}">${v ? `<div class="im"><img src="${img(v)}" alt=""><button type="button" data-rm>×</button></div>` : ''}<label class="add">${v ? 'Remplacer' : '+ Ajouter<br>une photo'}<input type="file" accept="image/*" hidden></label></div>`; break;
    case 'images': inner = `<div class="imgs" data-imgs='${esc(JSON.stringify(v || []))}'>${(v || []).map((p, i) => `<div class="im"><img src="${img(p)}" alt=""><button type="button" data-rmi="${i}">×</button></div>`).join('')}<label class="add">+ Ajouter<br>des photos<input type="file" accept="image/*" multiple hidden></label></div>`; break;
    case 'list': inner = `<div class="rows" data-list>${(v || []).map(x => `<div class="row" style="grid-template-columns:1fr 30px"><input class="inp" value="${esc(x)}"><button type="button" class="del">×</button></div>`).join('')}</div><button type="button" class="btn ghost sm" data-addl style="margin-top:8px">${ic('plus')}Ajouter</button>`; break;
    case 'rows': {
      const cols = f.fields.map(() => '1fr').join(' ') + ' 30px';
      const cell = (sf, val) => `<label class="ml"><small>${esc(sf.label)}</small>${sf.type === 'textarea' ? `<textarea class="inp" data-sk="${sf.k}" placeholder="${esc(sf.label)}" style="min-height:42px">${esc(val)}</textarea>` : sf.type === 'select' ? `<select class="inp" data-sk="${sf.k}">${sf.options.map(([ok, ol]) => `<option value="${esc(ok)}" ${String(val ?? '') === ok ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select>` : `<input class="inp" data-sk="${sf.k}" ${sf.type === 'number' ? 'type="number" step="any" inputmode="decimal"' : ''} placeholder="${esc(sf.label)}" value="${esc(val ?? '')}">`}</label>`;
      const row = r => `<div class="row srow" style="--cols:${cols}">${f.fields.map(sf => cell(sf, sf.k === 't' && !r.t && String(r.choix || '').trim() ? 'choix' : r[sf.k])).join('')}<button type="button" class="del">×</button></div>`;
      inner = `<div class="rows" data-rowsf>${(v || []).map(row).join('')}</div><button type="button" class="btn ghost sm" data-addr style="margin-top:8px">${ic('plus')}Ajouter une ligne</button><template>${row({})}</template>`;
      break;
    }
    default: inner = `<input class="inp" type="${t === 'email' ? 'email' : t === 'url' ? 'url' : 'text'}" data-in value="${esc(v)}">`;
  }
  return `<div class="f${wide}" data-f="${f.k}">${lab}${inner}${t !== 'rich' ? hint : ''}</div>`;
}
const RTE = [['h2', 'T1', 'Titre'], ['h3', 'T2', 'Sous-titre'], ['bold', '<b>G</b>', 'Gras'], ['italic', '<i>I</i>', 'Italique'], ['ul', '• Liste', 'Liste à puces'], ['ol', '1. Liste', 'Liste numérotée'], ['quote', '❝', 'Citation'], ['link', '🔗 Lien', 'Lien'], ['img', '🖼 Image', 'Insérer une image'], ['clear', '⌫', 'Effacer la mise en forme']];
function linkOptions() {
  const sc = S.schema, o = (sc.site_pages || []).map(([u, l]) => [u, l]);
  (S.cmsPages || []).forEach(p => o.push(['page.html?p=' + p.slug, 'Page : ' + p.titre]));
  return o;
}
function linkHTML(v) {
  const opts = linkOptions(), known = opts.some(o => o[0] === v);
  return `<div class="lnk" data-link><select>${opts.map(([u, l]) => `<option value="${esc(u)}" ${u === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}<option value="__" ${v && !known ? 'selected' : ''}>Autre lien (adresse web, téléphone…)</option><option value="" ${!v ? 'selected' : ''}>— Aucun lien —</option></select><input class="inp" placeholder="https://… ou tel:0550…" value="${esc(known ? '' : v || '')}" ${v && !known ? '' : 'hidden'} style="margin-top:6px"></div>`;
}
function formHTML(fields, data) { return `<div class="fg">${fields.map(f => fieldHTML(f, (data || {})[f.k] ?? (f.type === 'bool' ? false : ''))).join('')}</div>`; }
function bindForm(box) {
  $$('[data-pdf]', box).forEach(w => {
    const set = p => {
      w.dataset.pdf = p;
      w.innerHTML = (p ? `<a class="btn ghost sm" href="${img(p)}" target="_blank" rel="noopener">${ic('file')}${esc(p.split('/').pop())}</a><button type="button" class="btn ghost sm" data-rmpdf>Retirer</button>` : '<span class="muted small">Aucun PDF</span>')
        + `<label class="btn sm">${p ? 'Remplacer' : '+ Ajouter un PDF'}<input type="file" accept="application/pdf,.pdf" hidden></label>`;
      const rm = $('[data-rmpdf]', w); if (rm) rm.onclick = () => set('');
      $('input[type=file]', w).onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        const fd = new FormData(); fd.append('f', f);
        try { toast('Envoi du PDF…'); set((await api('upload_doc', fd)).path); toast('PDF envoyé'); } catch (err) { toast(err.message, 1); }
      };
    };
    set(w.dataset.pdf);
  });
  $$('[data-img]', box).forEach(w => {
    const set = p => { w.dataset.img = p; w.innerHTML = p ? `<div class="im"><img src="${img(p)}" alt=""><button type="button" data-rm>×</button></div><label class="add">Remplacer<input type="file" accept="image/*" hidden></label>` : `<label class="add">+ Ajouter<br>une photo<input type="file" accept="image/*" hidden></label>`; hook(); };
    const hook = () => {
      const rm = $('[data-rm]', w); if (rm) rm.onclick = () => set('');
      $('input[type=file]', w).onchange = async e => { if (!e.target.files[0]) return; try { set(await upload(e.target.files[0])); toast('Photo envoyée'); } catch (err) { toast(err.message, 1); } };
    };
    hook();
  });
  $$('[data-imgs]', box).forEach(w => {
    const draw = arr => { w.dataset.imgs = JSON.stringify(arr); w.innerHTML = arr.map((p, i) => `<div class="im"><img src="${img(p)}" alt="">${i ? `<button type="button" class="mv" data-first="${i}" title="Mettre en premier">★</button>` : ''}<button type="button" data-rmi="${i}">×</button></div>`).join('') + '<label class="add">+ Ajouter<br>des photos<input type="file" accept="image/*" multiple hidden></label>'; hook(); };
    const hook = () => {
      const arr = JSON.parse(w.dataset.imgs);
      $$('[data-rmi]', w).forEach(b => b.onclick = () => { arr.splice(+b.dataset.rmi, 1); draw(arr); });
      $$('[data-first]', w).forEach(b => b.onclick = () => { const [x] = arr.splice(+b.dataset.first, 1); arr.unshift(x); draw(arr); });
      $('input[type=file]', w).onchange = async e => { for (const f of e.target.files) { try { arr.push(await upload(f)); } catch (err) { toast(err.message, 1); } } draw(arr); };
    };
    hook();
  });
  $$('[data-rte]', box).forEach(w => {
    const ed = $('.rte-ed', w);
    ed.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
    $$('[data-cmd]', w).forEach(b => b.onmousedown = e => {
      e.preventDefault(); ed.focus();
      const c = b.dataset.cmd;
      if (c === 'h2' || c === 'h3') document.execCommand('formatBlock', false, document.queryCommandValue('formatBlock').toLowerCase() === c ? 'p' : c);
      else if (c === 'quote') document.execCommand('formatBlock', false, 'blockquote');
      else if (c === 'ul') document.execCommand('insertUnorderedList');
      else if (c === 'ol') document.execCommand('insertOrderedList');
      else if (c === 'link') { const u = prompt('Adresse du lien (https://…)'); if (u) document.execCommand('createLink', false, u); }
      else if (c === 'clear') { document.execCommand('removeFormat'); document.execCommand('formatBlock', false, 'p'); }
      else if (c === 'img') {
        const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/*';
        const sel = window.getSelection(), rng = sel.rangeCount ? sel.getRangeAt(0) : null;
        fi.onchange = async () => { try { const p = await upload(fi.files[0]); ed.focus(); if (rng) { sel.removeAllRanges(); sel.addRange(rng); } document.execCommand('insertHTML', false, `<img src="../${p}" alt="">`); } catch (err) { toast(err.message, 1); } };
        fi.click();
      } else document.execCommand(c);
    });
  });
  $$('[data-link]', box).forEach(w => { const sel = $('select', w), inp = $('input', w); sel.onchange = () => { inp.hidden = sel.value !== '__'; if (!inp.hidden) inp.focus(); }; });
  const delB = () => $$('.rows .del', box).forEach(b => b.onclick = () => b.parentNode.remove());
  $$('[data-addl]', box).forEach(b => b.onclick = () => { b.previousElementSibling.insertAdjacentHTML('beforeend', '<div class="row" style="grid-template-columns:1fr 30px"><input class="inp"><button type="button" class="del">×</button></div>'); delB(); });
  $$('[data-addr]', box).forEach(b => b.onclick = () => { b.previousElementSibling.appendChild(b.nextElementSibling.content.cloneNode(true)); delB(); });
  delB();
}
function readForm(fields, box) {
  const out = {};
  fields.forEach(f => {
    const w = $(`[data-f="${f.k}"]`, box); if (!w) return;
    const t = f.type || 'text';
    if (t === 'bool') out[f.k] = $('[data-in]', w).checked;
    else if (t === 'image') out[f.k] = $('[data-img]', w).dataset.img;
    else if (t === 'pdf') out[f.k] = $('[data-pdf]', w).dataset.pdf;
    else if (t === 'images') out[f.k] = JSON.parse($('[data-imgs]', w).dataset.imgs);
    else if (t === 'list') out[f.k] = $$('[data-list] input', w).map(i => i.value).filter(x => x.trim());
    else if (t === 'rows') out[f.k] = $$('[data-rowsf] .row', w).map(r => Object.fromEntries($$('[data-sk]', r).map(i => [i.dataset.sk, i.value])));
    else if (t === 'html') out[f.k] = $('.rte-ed', w).innerHTML.replace(/src="\.\.\/(uploads\/)/g, 'src="$1');
    else if (t === 'link') { const sel = $('select', w); out[f.k] = sel.value === '__' ? $('input', w).value.trim() : sel.value; }
    else out[f.k] = $('[data-in]', w).value;
  });
  return out;
}

// ------------------------------------------------------------------ Tableau de bord
async function vDash() {
  const s = await api('stats');
  const sc = S.schema;
  for (const F of Object.values(sc.forms)) await loadRefs(F.fields);
  let html = head('Tableau de bord', `<a class="btn ghost" href="${esc(sc.site_url || '../index.html')}" target="_blank">Voir le site ↗</a>`);
  for (const [k, F] of Object.entries(sc.forms)) {
    const st = s.forms[k], lab = Object.fromEntries(F.statuses);
    html += `<div class="grid g4" style="margin-bottom:16px">
      <div class="card kpi o"><small>${esc(F.label)} — total</small><b>${st.total}</b><span>${st.week} ces 7 derniers jours</span></div>
      ${F.statuses.slice(0, 3).map(([sk, sl]) => `<div class="card kpi"><small>${esc(sl)}</small><b>${st.by[sk] || 0}</b><span>${esc(F.label.toLowerCase())}</span></div>`).join('')}</div>
     <div class="grid g3" style="margin-bottom:16px">${(F.stats || []).map(g => {
       const f = F.fields.find(x => x.k === g) || { label: g }, entries = Object.entries(st.groups[g] || {}).slice(0, 6), mx = Math.max(1, ...entries.map(e => e[1]));
       return `<div class="card"><h2>Par ${esc(f.label.toLowerCase())}</h2>${entries.length ? entries.map(([n, c]) => `<div class="hbar"><span title="${esc(n)}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(n)}</span><span class="tr"><i style="width:${c / mx * 100}%"></i></span><span class="r small">${c}</span></div>`).join('') : '<p class="muted small">Aucune donnée pour le moment</p>'}</div>`;
     }).join('')}
      <div class="card"><h2>Dernières ${esc(F.label.toLowerCase())}</h2>${st.recent.length ? st.recent.map(r => `<a href="#form:${k}" style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);text-decoration:none;color:inherit"><span><b>${esc((F.title || []).map(t => r.data[t]).join(' '))}</b><div class="muted small">${esc(r.data.ev_label || '')} · ${dt(r.created)}</div></span><span class="pill ${r.status}">${esc(lab[r.status] || r.status)}</span></a>`).join('') : '<p class="muted small">Rien pour le moment</p>'}</div>
     </div>`;
  }
  html += `<div class="card"><h2>Contenu du site</h2><div class="chips">${Object.entries(sc.collections).map(([k, c]) => `<a class="btn ghost sm" href="#coll:${k}">${ic(c.icon)}${esc(c.label)} · ${s.colls[k]}</a>`).join('')}${sc.pages.map((p, i) => `<a class="btn ghost sm" href="#page:${i}">${ic('page')}${esc(p.label)}</a>`).join('')}</div></div>`;
  $('#main').innerHTML = html;
}

// ------------------------------------------------------------------ Formulaires reçus (inscriptions, contact…)
const FS = { status: '', q: '' };
async function vForm(k) {
  const F = S.schema.forms[k];
  await loadRefs(F.fields);
  const r = await api('subs', null, `&f=${k}&status=${FS.status}&q=${encodeURIComponent(FS.q)}`);
  const lab = Object.fromEntries(F.statuses), fl = Object.fromEntries(F.fields.map(f => [f.k, f]));
  const val = (d, kk) => d[kk + '_label'] || d[kk] || '';
  $('#main').innerHTML = head(esc(F.label), `<button class="btn ghost" id="csv">${ic('dl')}Exporter (Excel)</button>`) + `
  <div class="tabs scrollx">${[['', 'Toutes'], ...F.statuses].map(([s, l]) => `<button data-st="${s}" class="${FS.status === s ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
  <div class="bar"><input class="inp" id="fq" placeholder="Rechercher : nom, e-mail, téléphone, n°…" value="${esc(FS.q)}"><span class="muted small">${r.subs.length} résultat(s)</span></div>
  ${r.subs.length ? `<div class="tw"><table class="t m-subs"><thead><tr><th>N°</th><th>Date</th><th>Nom</th>${F.list.map(c => `<th>${esc(fl[c] ? fl[c].label : c)}</th>`).join('')}<th>Statut</th></tr></thead><tbody>
  ${r.subs.map(s => `<tr class="cl" data-id="${s.id}"><td class="c-num"><b>${esc(s.ref)}</b>${s.file_name ? ` <span title="Fichier joint">📎</span>` : ''}</td><td class="small c-x">${dt(s.created)}</td><td class="c-cli">${esc((F.title || []).map(t => s.data[t]).join(' '))}<div class="muted small">${esc(s.data.email || '')}</div><div class="muted small mo">${dt(s.created)}</div></td>${F.list.map(c => `<td class="small c-f" data-l="${esc(fl[c] ? fl[c].label : c)} : ">${esc(val(s.data, c))}</td>`).join('')}<td class="c-st"><span class="pill ${s.status}">${esc(lab[s.status] || s.status)}</span></td></tr>`).join('')}
  </tbody></table></div>` : '<div class="card empty">Aucune entrée pour le moment.</div>'}`;
  $('#csv').onclick = async () => { const res = await fetch(`${API}?a=csv&f=${k}`, { headers: { 'X-WM': '1' }, credentials: 'same-origin' }); const a = document.createElement('a'); a.href = URL.createObjectURL(await res.blob()); a.download = `${k}.csv`; a.click(); };
  $$('[data-st]').forEach(b => b.onclick = () => { FS.status = b.dataset.st; vForm(k); });
  let deb; $('#fq').oninput = e => { clearTimeout(deb); deb = setTimeout(() => { FS.q = e.target.value; vForm(k).then(() => { const q = $('#fq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }); }, 350); };
  $$('tr.cl').forEach(tr => tr.onclick = () => openSub(k, tr.dataset.id));
}
async function openSub(k, id) {
  const F = S.schema.forms[k];
  const { sub: s } = await run(() => api('sub', null, `&id=${id}`));
  const d = s.data, tel = d.tel || '';
  const wa = tel ? '213' + tel.replace(/\D/g, '').replace(/^0/, '') : '';
  const dr = drawer(`${esc(F.label.replace(/s$/, ''))} ${esc(s.ref)}`, `
   <div class="card"><h2>${esc((F.title || []).map(t => d[t]).join(' '))}</h2>
    <div class="bar" style="margin:0 0 12px">${tel ? `<a class="btn sm navy" href="tel:${esc(tel)}">${ic('phone')}Appeler</a><a class="btn sm ghost" target="_blank" rel="noopener" href="https://wa.me/${wa}">WhatsApp</a>` : ''}${d.email ? `<a class="btn sm ghost" href="mailto:${esc(d.email)}">E-mail</a>` : ''}${s.file_name ? `<a class="btn sm ghost" href="${API}?a=file&id=${s.id}">${ic('file')}${esc(s.file_name)}</a>` : ''}</div>
    <table class="t"><tbody>${F.fields.filter(f => d[f.k] && !(f.when && Object.keys(f.when).some(w => d[w] !== f.when[w]))).map(f => `<tr><td class="muted" style="width:38%">${esc(f.label)}</td><td><b>${esc(d[f.k + '_label'] || d[f.k])}</b></td></tr>`).join('')}${(d._extra || []).map(([q, v]) => `<tr><td class="muted" style="width:38%">${esc(q)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}<tr><td class="muted">Reçue le</td><td>${dt(s.created)}</td></tr></tbody></table></div>
   <div class="card"><h2>Suivi</h2><div class="fg"><label class="f"><span>Statut</span><select id="sst">${F.statuses.map(([v, l]) => `<option value="${v}" ${s.status === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="f full"><span>Note interne</span><textarea id="snote">${esc(s.note || '')}</textarea></label></div></div>`,
   `<button class="btn red sm" id="sdel">Supprimer</button><button class="btn" id="ssave">Enregistrer</button>`);
  $('#ssave', dr).onclick = async () => { await run(() => api('sub_update', { id: s.id, status: $('#sst', dr).value, note: $('#snote', dr).value }), 'Enregistré'); dr.close(); render(); };
  $('#sdel', dr).onclick = async () => { if (!confirm('Supprimer définitivement cette entrée ?')) return; await run(() => api('sub_delete', { id: s.id }), 'Supprimé'); dr.close(); render(); };
}

// ------------------------------------------------------------------ Rubriques
async function vColl(k) {
  const C = S.schema.collections[k];
  await loadRefs(C.fields);
  const { items } = await api('items', null, `&c=${k}`);
  $('#main').innerHTML = head(esc(C.label), `<button class="btn" id="add" aria-label="Ajouter">${ic('plus')}<span class="tl">Ajouter</span></button>`) + `
   ${k === 'evenements' ? `<div class="card" style="margin-bottom:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span><b>Lien du formulaire d'inscription</b><div class="muted small">À partager (WhatsApp, Facebook, e-mail…). Chaque événement a aussi son propre lien : bouton « Copier le lien » sur sa ligne.</div></span><button class="btn sm" data-cplink="inscription.html">Copier le lien</button></div>` : ''}
   <p class="hint" style="margin-bottom:12px">Faites glisser ⠿ pour changer l'ordre d'affichage. Cliquez sur une ligne pour la modifier.</p>
   <div class="items" id="its">${items.map(it => `<div class="it ${+it._active ? '' : 'off'}" draggable="true" data-id="${it._id}"><span class="h">⠿</span>${C.image && it[C.image] ? `<img class="thumb" src="${img(it[C.image])}" alt="">` : ytThumb(it.lien) ? `<img class="thumb" src="${ytThumb(it.lien)}" alt="">` : `<span class="thumb" style="display:grid;place-items:center;background:#f2f4f7;border-radius:6px">${ic(C.icon)}</span>`}
    <span><b>${esc(it[C.title] || '(sans titre)')}</b>${C.subtitle && it[C.subtitle] ? `<div class="muted small">${esc(it[C.subtitle])}</div>` : ''}</span>${+it._active ? '' : '<span class="pill">Masqué</span>'}${k === 'evenements' && it.id ? `<button class="btn ghost sm" data-cplink="inscription.html?ev=${esc(encodeURIComponent(it.id))}">Copier le lien</button>` : ''}</div>`).join('') || '<div class="card empty">Aucun élément.</div>'}</div>`;
  $('#add').onclick = () => editItem(k, null);
  $$('[data-cplink]').forEach(b => b.onclick = e => { e.stopPropagation(); copyLink(b.dataset.cplink); });
  let drag;
  $$('.it').forEach(el => {
    el.onclick = () => editItem(k, items.find(i => i._id == el.dataset.id));
    el.ondragstart = () => { drag = el; el.classList.add('drag'); };
    el.ondragend = async () => { el.classList.remove('drag'); await run(() => api('items_order', { c: k, ids: $$('.it').map(x => +x.dataset.id) }), 'Ordre enregistré'); };
    el.ondragover = e => { e.preventDefault(); if (!drag || drag === el) return; const r = el.getBoundingClientRect(); el.parentNode.insertBefore(drag, e.clientY > r.top + r.height / 2 ? el.nextSibling : el); };
  });
}
function editItem(k, it) {
  const C = S.schema.collections[k];
  const d = drawer(it ? esc(it[C.title] || 'Modifier') : 'Ajouter — ' + esc(C.label), `<div class="card">${formHTML(C.fields, it)}<label class="chk" style="margin-top:14px"><input type="checkbox" id="iact" ${!it || +it._active ? 'checked' : ''}> Visible sur le site</label></div>`,
    `${it ? '<button class="btn red sm" id="idel">Supprimer</button>' : ''}<button class="btn" id="isave">Enregistrer</button>`);
  bindForm(d);
  $('#isave', d).onclick = async () => { await run(() => api('item_save', { c: k, _id: it ? it._id : 0, active: $('#iact', d).checked, data: readForm(C.fields, d) }), 'Enregistré'); S.refs[k] = null; d.close(); vColl(k); };
  const del = $('#idel', d);
  if (del) del.onclick = async () => { if (!confirm('Supprimer définitivement cet élément ?')) return; await run(() => api('item_delete', { c: k, _id: it._id }), 'Supprimé'); S.refs[k] = null; d.close(); vColl(k); };
}

// ------------------------------------------------------------------ Contenu des pages
async function vPage(i) {
  const P = S.schema.pages[+i];
  if (S.schema.cms && !S.cmsPages) await loadCmsPages();
  for (const sec of P.sections) await loadRefs(sec.fields);
  const datas = await Promise.all(P.sections.map(sec => api('section', null, `&k=${sec.k}`)));
  $('#main').innerHTML = head(esc(P.label)) + `<div class="secs">${P.sections.map((sec, n) => `<div class="card" data-sec="${sec.k}"><h2>${esc(sec.label)}</h2>${formHTML(sec.fields, datas[n].data)}<div class="bar" style="margin:14px 0 0;justify-content:flex-end"><button class="btn" data-save>Enregistrer</button></div></div>`).join('')}</div>`;
  bindForm($('#main'));
  $$('[data-sec]').forEach(card => {
    const sec = P.sections.find(s => s.k === card.dataset.sec);
    $('[data-save]', card).onclick = () => run(() => api('section_save', { k: sec.k, data: readForm(sec.fields, card) }), 'Modifications enregistrées');
  });
}

// ------------------------------------------------------------------ Réglages
async function vSettings() {
  $('#main').innerHTML = head('Réglages') + `<div class="grid g2" style="align-items:start">
   <div class="card"><h2>Mode maquette</h2><label class="chk"><input type="checkbox" id="maq" ${S.maquette ? 'checked' : ''}> Afficher le filigrane « Maquette » et la protection anti-copie</label><p class="hint" style="margin-top:6px">À décocher lors de la mise en ligne définitive.</p><button class="btn sm" id="maqs" style="margin-top:12px">Enregistrer</button></div>
   <div class="card"><h2>Mon mot de passe</h2><div class="fg"><label class="f"><span>Mot de passe actuel</span><input class="inp" type="password" id="pw0" autocomplete="current-password"></label><label class="f"><span>Nouveau (8 caractères min.)</span><input class="inp" type="password" id="pw1" autocomplete="new-password"></label></div><button class="btn navy sm" id="pwb" style="margin-top:10px">Changer le mot de passe</button></div></div>`;
  $('#maqs').onclick = () => run(() => api('settings_save', { maquette: $('#maq').checked }), 'Réglage enregistré').then(() => S.maquette = $('#maq').checked);
  $('#pwb').onclick = () => run(() => api('password', { old: $('#pw0').value, new: $('#pw1').value }), 'Mot de passe changé').then(() => { $('#pw0').value = $('#pw1').value = ''; });
}

// ------------------------------------------------------------------ Webminds CMS : pages à blocs
async function loadCmsPages() { S.cmsPages = (await api('cms_list', null, '&k=pages')).rows; return S.cmsPages; }
async function vPages() {
  const rows = await loadCmsPages();
  $('#main').innerHTML = head('Pages', `<button class="btn" id="add" aria-label="Ajouter">${ic('plus')}<span class="tl">Nouvelle page</span></button>`) + `
   <p class="hint" style="margin-bottom:12px">Créez des pages en empilant des blocs (bannière, texte, photos, FAQ…). Ajoutez-les ensuite au <a href="#menu">menu du site</a>.</p>
   ${rows.length ? `<div class="tw"><table class="t m-pages"><thead><tr><th>Page</th><th>Adresse</th><th>Blocs</th><th>Statut</th><th></th></tr></thead><tbody>${rows.map(p => `<tr class="cl" data-id="${p._id}"><td class="c-num"><b>${esc(p.titre)}</b></td><td class="small muted c-f">page.html?p=${esc(p.slug)}</td><td class="c-f small muted" data-l="Blocs : ">${(p.blocks || []).length}</td><td class="c-st">${p.published ? '<span class="pill ok">Publiée</span>' : '<span class="pill">Brouillon</span>'}</td><td class="r c-x"><a class="btn ghost sm" target="_blank" href="${esc(siteUrl('page.html?p=' + p.slug))}" onclick="event.stopPropagation()">Voir ↗</a></td></tr>`).join('')}</tbody></table></div>` : '<div class="card empty">Aucune page pour le moment. Cliquez sur « Nouvelle page ».</div>'}`;
  $('#add').onclick = () => editPage(null);
  $$('tr.cl').forEach(tr => tr.onclick = () => editPage(rows.find(r => r._id == tr.dataset.id)));
}
async function copyLink(u) {
  const url = new URL(siteUrl(u), location.href).href;
  try { await navigator.clipboard.writeText(url); toast('Lien copié : ' + url); }
  catch (e) { prompt('Copiez ce lien :', url); }
}
const siteUrl = u => (S.schema.site_url || '../index.html').replace(/[^/]*$/, '') + u;
function editPage(p0) {
  const B = S.blocks;
  S.cmsPages = S.cmsPages || [];
  const p = JSON.parse(JSON.stringify(p0 || { titre: '', slug: '', seo: '', published: true, blocks: [] }));
  const d = drawer(p0 ? esc(p.titre) : 'Nouvelle page', '<div id="pe"></div>', `${p0 ? `<a class="btn ghost sm" target="_blank" href="${esc(siteUrl('page.html?p=' + p.slug))}">Voir ↗</a><button class="btn red sm" id="pdel">Supprimer</button>` : ''}<button class="btn" id="psave">Enregistrer</button>`);
  $('.pn', d).style.width = 'min(980px,100%)';
  const box = $('#pe', d);
  const sync = () => {
    p.titre = $('#pt', box).value; p.slug = $('#ps', box).value; p.seo = $('#pseo', box).value; p.published = $('#ppub', box).checked;
    $$('[data-bi]', box).forEach(card => { const i = +card.dataset.bi; p.blocks[i].d = readForm(B[p.blocks[i].t].fields, card); });
  };
  const draw = () => {
    box.innerHTML = `<div class="card"><div class="fg"><label class="f"><span>Titre de la page *</span><input class="inp" id="pt" value="${esc(p.titre)}"></label>
      <label class="f"><span>Adresse (laisser vide = automatique)</span><input class="inp" id="ps" value="${esc(p.slug)}" placeholder="ex. notre-equipe"></label>
      <label class="f full"><span>Description pour Google (facultatif)</span><input class="inp" id="pseo" value="${esc(p.seo)}" maxlength="300"></label>
      <label class="f full"><span class="chk"><input type="checkbox" id="ppub" ${p.published ? 'checked' : ''}> Publiée (visible sur le site)</span></label></div></div>
     ${p.blocks.map((b, i) => `<div class="card blk" data-bi="${i}"><div class="blk-h"><b>${i + 1}. ${esc(B[b.t].label)}</b><span><button type="button" class="btn ghost sm" data-up="${i}" ${i ? '' : 'disabled'}>↑</button><button type="button" class="btn ghost sm" data-down="${i}" ${i < p.blocks.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="btn red sm" data-rmb="${i}">Retirer</button></span></div>${formHTML(B[b.t].fields, b.d)}</div>`).join('')}
     <div class="card"><h2>${ic('plus')} Ajouter un bloc</h2><div class="blk-pick">${Object.entries(B).map(([k, b]) => `<button type="button" data-addb="${k}"><b>${esc(b.label)}</b><small>${esc(b.desc)}</small></button>`).join('')}</div></div>`;
    bindForm(box);
    $$('[data-addb]', box).forEach(b => b.onclick = () => { sync(); p.blocks.push({ t: b.dataset.addb, d: {} }); draw(); setTimeout(() => { const l = $$('.blk', box).pop(); l && l.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50); });
    $$('[data-rmb]', box).forEach(b => b.onclick = () => { if (!confirm('Retirer ce bloc ?')) return; sync(); p.blocks.splice(+b.dataset.rmb, 1); draw(); });
    $$('[data-up]', box).forEach(b => b.onclick = () => { sync(); const i = +b.dataset.up; [p.blocks[i - 1], p.blocks[i]] = [p.blocks[i], p.blocks[i - 1]]; draw(); });
    $$('[data-down]', box).forEach(b => b.onclick = () => { sync(); const i = +b.dataset.down; [p.blocks[i + 1], p.blocks[i]] = [p.blocks[i], p.blocks[i + 1]]; draw(); });
  };
  draw();
  $('#psave', d).onclick = async () => { sync(); const r = await run(() => api('cms_save', { k: 'pages', _id: p._id || 0, data: p }), 'Page enregistrée'); p._id = r._id; p.slug = r.slug; d.close(); vPages(); };
  const del = $('#pdel', d);
  if (del) del.onclick = async () => { if (!confirm('Supprimer définitivement cette page ?')) return; await run(() => api('cms_delete', { _id: p._id }), 'Page supprimée'); d.close(); vPages(); };
}

// ------------------------------------------------------------------ Webminds CMS : articles
const POST_FIELDS = [
  { k: 'titre', label: 'Titre', required: true }, { k: 'date', label: 'Date', type: 'date' }, { k: 'categorie', label: 'Catégorie', hint: 'Ex. Congrès, Formation, Partenariat' },
  { k: 'image', label: 'Photo de couverture', type: 'image' }, { k: 'extrait', label: 'Résumé (affiché dans la liste)', type: 'textarea' }, { k: 'contenu', label: 'Article', type: 'html' }, { k: 'seo', label: 'Description pour Google (facultatif)' }
];
async function vPosts() {
  const { rows } = await api('cms_list', null, '&k=posts');
  const lab = S.schema.cms.blog_label || 'Articles';
  $('#main').innerHTML = head(esc(lab), `<button class="btn" id="add" aria-label="Ajouter">${ic('plus')}<span class="tl">Nouvel article</span></button>`) + `
   <div class="items">${rows.map(p => `<div class="it ${p.published ? '' : 'off'}" data-id="${p._id}" style="grid-template-columns:60px 1fr auto">${p.image ? `<img class="thumb" src="${img(p.image)}" alt="">` : `<span class="thumb" style="display:grid;place-items:center;background:#f2f4f7;border-radius:6px">${ic('blog')}</span>`}
    <span><b>${esc(p.titre)}</b><div class="muted small">${esc(p.date ? new Date(p.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '')}${p.categorie ? ' · ' + esc(p.categorie) : ''}</div></span>${p.published ? '<span class="pill ok">Publié</span>' : '<span class="pill">Brouillon</span>'}</div>`).join('') || '<div class="card empty">Aucun article pour le moment.</div>'}</div>`;
  $('#add').onclick = () => editPost(null);
  $$('.it').forEach(el => el.onclick = () => editPost(rows.find(r => r._id == el.dataset.id)));
}
function editPost(p) {
  const v = p ? { ...p } : { date: new Date().toISOString().slice(0, 10), published: true };
  const d = drawer(p ? esc(p.titre) : 'Nouvel article', `<div class="card">${formHTML(POST_FIELDS, v)}<label class="chk" style="margin-top:14px"><input type="checkbox" id="ppub" ${v.published ? 'checked' : ''}> Publié (visible sur le site)</label></div>`,
    `${p ? `<a class="btn ghost sm" target="_blank" href="${esc(siteUrl('article.html?a=' + p.slug))}">Voir ↗</a><button class="btn red sm" id="pdel">Supprimer</button>` : ''}<button class="btn" id="psave">Enregistrer</button>`);
  $('.pn', d).style.width = 'min(900px,100%)';
  bindForm(d);
  $('#psave', d).onclick = async () => { const data = { ...readForm(POST_FIELDS, d), slug: p ? p.slug : '', published: $('#ppub', d).checked }; await run(() => api('cms_save', { k: 'posts', _id: p ? p._id : 0, data }), 'Article enregistré'); d.close(); vPosts(); };
  const del = $('#pdel', d);
  if (del) del.onclick = async () => { if (!confirm('Supprimer définitivement cet article ?')) return; await run(() => api('cms_delete', { _id: p._id }), 'Article supprimé'); d.close(); vPosts(); };
}

// ------------------------------------------------------------------ Webminds CMS : menu
async function vMenu() {
  const r = await api('menu');
  S.cmsPages = r.pages;
  const items = r.menu.items || [];
  const row = it => `<div class="mrow"><span class="h">⠿</span><input class="inp" data-k="label" placeholder="Texte du lien" value="${esc(it.label || '')}"><div>${linkHTML(it.url || '')}</div><label class="chk small"><input type="checkbox" data-k="btn" ${it.btn ? 'checked' : ''}> Bouton</label><button type="button" class="del" title="Retirer">×</button></div>`;
  $('#main').innerHTML = head('Menu du site', `<button class="btn" id="msave">Enregistrer</button>`) + `
   <div class="card"><p class="hint" style="margin-bottom:12px">Liens affichés en haut du site, dans cet ordre (faites glisser ⠿). « Bouton » met le lien en valeur, comme « S'inscrire ».</p>
   <div id="mrows">${items.map(row).join('')}</div><button class="btn ghost sm" id="madd" style="margin-top:10px">${ic('plus')}Ajouter un lien</button></div>`;
  const bind = () => {
    bindForm($('#mrows'));
    $$('#mrows .del').forEach(b => b.onclick = () => b.closest('.mrow').remove());
    let drag;
    $$('#mrows .mrow').forEach(el => {
      const h = $('.h', el);
      h.onmousedown = () => el.draggable = true; el.ondragend = () => { el.draggable = false; el.classList.remove('drag'); };
      el.ondragstart = () => { drag = el; el.classList.add('drag'); };
      el.ondragover = e => { e.preventDefault(); if (!drag || drag === el) return; const rc = el.getBoundingClientRect(); el.parentNode.insertBefore(drag, e.clientY > rc.top + rc.height / 2 ? el.nextSibling : el); };
    });
  };
  bind();
  $('#madd').onclick = () => { $('#mrows').insertAdjacentHTML('beforeend', row({})); bind(); };
  $('#msave').onclick = () => run(() => api('menu_save', { items: $$('#mrows .mrow').map(el => { const sel = $('[data-link] select', el); return { label: $('[data-k=label]', el).value, url: sel.value === '__' ? $('[data-link] input', el).value.trim() : sel.value, btn: $('[data-k=btn]', el).checked }; }) }), 'Menu enregistré');
}

const VIEWS = { dash: vDash, form: vForm, coll: vColl, page: vPage, settings: vSettings, pages: vPages, posts: vPosts, menu: vMenu };
async function boot() {
  try { const r = await api('me'); S.user = r.user; S.schema = r.schema; S.maquette = r.maquette; S.blocks = r.blocks; document.title = 'Administration · ' + r.schema.site; }
  catch (e) { S.user = null; }
  render();
}
// Réordonner au doigt (téléphone) : appui sur la poignée ⠿ puis glisser
(() => {
  let row = null;
  document.addEventListener('touchstart', e => {
    const h = e.target.closest('.h'); if (!h) return;
    row = h.closest('.it, .mrow'); if (!row) return;
    e.preventDefault(); row.classList.add('drag');
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    if (!row) return; e.preventDefault();
    const t = e.touches[0], el = document.elementFromPoint(t.clientX, t.clientY);
    const over = el && el.closest('.it, .mrow');
    if (over && over !== row && over.parentNode === row.parentNode) {
      const r = over.getBoundingClientRect();
      over.parentNode.insertBefore(row, t.clientY > r.top + r.height / 2 ? over.nextSibling : over);
    }
  }, { passive: false });
  const end = () => { if (!row) return; const r = row; row = null; r.classList.remove('drag'); if (r.ondragend) r.ondragend(); };
  document.addEventListener('touchend', end); document.addEventListener('touchcancel', end);
})();

S.view = location.hash.slice(1) || 'dash';
boot();
})();
