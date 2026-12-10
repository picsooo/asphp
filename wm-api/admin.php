<?php
// API de l'espace d'administration (générique, piloté par schema.json)
require __DIR__ . '/lib.php';

$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('wmadm');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => $secure]);
session_start();
$a = (string)($_GET['a'] ?? '');
// Téléchargement de fichier : lien direct (session obligatoire), sinon en-tête anti-CSRF requis
if ($a !== 'file' && ($_SERVER['HTTP_X_WM'] ?? '') !== '1') fail('Requête refusée', 403);
$b = ($_SERVER['REQUEST_METHOD'] === 'POST' && empty($_FILES)) ? body() : [];
$S = wm_schema();

if ($a === 'login') {
    $_SESSION['fails'] = $_SESSION['fails'] ?? 0;
    if ($_SESSION['fails'] >= 5 && ($_SESSION['fail_t'] ?? 0) > time() - 300) fail('Trop de tentatives. Réessayez dans 5 minutes.', 429);
    $st = db()->prepare('SELECT * FROM wm_admins WHERE username=?');
    $st->execute([trim((string)($b['user'] ?? ''))]);
    $u = $st->fetch();
    if (!$u || !password_verify((string)($b['pass'] ?? ''), $u['pass'])) { $_SESSION['fails']++; $_SESSION['fail_t'] = time(); usleep(600000); fail('Identifiant ou mot de passe incorrect', 401); }
    session_regenerate_id(true);
    $_SESSION = ['uid' => (int)$u['id'], 'user' => $u['username']];
    json_out(['ok' => true, 'user' => $u['username']]);
}
if ($a === 'logout') { $_SESSION = []; session_destroy(); json_out(['ok' => true]); }
if (empty($_SESSION['uid'])) fail('Non connecté', 401);

$pdo = db();
$findSec = function (string $k) use ($S) { foreach ($S['pages'] as $p) foreach ($p['sections'] as $s) if ($s['k'] === $k) return $s; return null; };

switch ($a) {
case 'me': json_out(['ok' => true, 'user' => $_SESSION['user'], 'schema' => $S, 'blocks' => wm_blocks(), 'maquette' => (bool)kv_get('set:maquette', true)]);

// ---------------------------------------------------------------- Webminds CMS
case 'cms_list': { $k = $_GET['k'] === 'posts' ? 'posts' : 'pages'; json_out(['ok' => true, 'rows' => cms_rows($k, true)]); }
case 'cms_save': {
    $k = ($b['k'] ?? '') === 'posts' ? 'posts' : 'pages';
    $d = (array)($b['data'] ?? []);
    $titre = mb_substr(trim((string)($d['titre'] ?? '')), 0, 200);
    if ($titre === '') fail('Le titre est obligatoire');
    $data = ['titre' => $titre, 'seo' => mb_substr(trim((string)($d['seo'] ?? '')), 0, 300)];
    if ($k === 'pages') $data['blocks'] = clean_blocks($d['blocks'] ?? []);
    else {
        $data['date'] = preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($d['date'] ?? '')) ? $d['date'] : date('Y-m-d');
        $data['categorie'] = mb_substr(trim((string)($d['categorie'] ?? '')), 0, 80);
        $data['image'] = (string)($d['image'] ?? '');
        $data['extrait'] = mb_substr(trim((string)($d['extrait'] ?? '')), 0, 600);
        $data['contenu'] = clean_html((string)($d['contenu'] ?? ''));
    }
    $id = (int)($b['_id'] ?? 0);
    $slug = slugify((string)($d['slug'] ?? '')) ?: slugify($titre) ?: $k;
    $base = $slug; $i = 2;
    $chk = $pdo->prepare('SELECT 1 FROM wm_items WHERE coll=? AND slug=? AND id<>?');
    while (true) { $chk->execute(['_' . $k, $slug, $id]); if (!$chk->fetch()) break; $slug = $base . '-' . $i++; }
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    $pub = empty($d['published']) ? 0 : 1;
    if ($id) $pdo->prepare('UPDATE wm_items SET slug=?, data=?, active=?, updated=? WHERE id=? AND coll=?')->execute([$slug, $json, $pub, time(), $id, '_' . $k]);
    else { $pdo->prepare('INSERT INTO wm_items (coll,slug,data,sort,active,updated) VALUES (?,?,?,?,?,?)')->execute(['_' . $k, $slug, $json, 0, $pub, time()]); $id = (int)$pdo->lastInsertId(); }
    json_out(['ok' => true, 'slug' => $slug, '_id' => $id]);
}
case 'cms_delete': { $pdo->prepare("DELETE FROM wm_items WHERE id=? AND coll IN ('_pages','_posts')")->execute([(int)($b['_id'] ?? 0)]); json_out(['ok' => true]); }
case 'menu': json_out(['ok' => true, 'menu' => kv_get('c:_menu', ['items' => []]), 'pages' => array_map(fn($p) => ['slug' => $p['slug'], 'titre' => $p['titre']], cms_rows('pages', true))]);
case 'menu_save': {
    $items = [];
    $lf = ['type' => 'link'];
    foreach ((array)($b['items'] ?? []) as $it) {
        $lab = mb_substr(trim((string)($it['label'] ?? '')), 0, 60);
        $url = clean_field($lf, $it['url'] ?? '');
        if ($lab === '' || $url === '') continue;
        $items[] = ['label' => $lab, 'url' => $url, 'btn' => !empty($it['btn']), 'cls' => !empty($it['btn']) ? 'btn' : ''];
    }
    kv_set('c:_menu', ['items' => $items]);
    json_out(['ok' => true]);
}

case 'stats': {
    $out = ['forms' => []];
    foreach ($S['forms'] as $k => $F) {
        $st = $pdo->prepare('SELECT status, COUNT(*) n FROM wm_subs WHERE form=? GROUP BY status'); $st->execute([$k]);
        $by = []; foreach ($st as $r) $by[$r['status']] = (int)$r['n'];
        $rec = $pdo->prepare('SELECT id, ref, created, status, data FROM wm_subs WHERE form=? ORDER BY created DESC LIMIT 6'); $rec->execute([$k]);
        $recent = array_map(function ($r) { $r['data'] = json_decode($r['data'], true); return $r; }, $rec->fetchAll());
        $groups = [];
        foreach ($F['stats'] ?? [] as $gk) {
            $all = $pdo->prepare("SELECT data FROM wm_subs WHERE form=? AND status<>'cancelled'"); $all->execute([$k]);
            $g = [];
            foreach ($all as $r) { $d = json_decode($r['data'], true); $v = $d[$gk . '_label'] ?? $d[$gk] ?? '—'; $g[$v] = ($g[$v] ?? 0) + 1; }
            arsort($g);
            $groups[$gk] = $g;
        }
        $wk = $pdo->prepare('SELECT COUNT(*) FROM wm_subs WHERE form=? AND created>=?'); $wk->execute([$k, time() - 7 * 86400]);
        $out['forms'][$k] = ['total' => array_sum($by), 'by' => $by, 'recent' => $recent, 'groups' => $groups, 'week' => (int)$wk->fetchColumn()];
    }
    $out['colls'] = [];
    foreach ($S['collections'] as $k => $_) { $c = $pdo->prepare('SELECT COUNT(*) FROM wm_items WHERE coll=?'); $c->execute([$k]); $out['colls'][$k] = (int)$c->fetchColumn(); }
    json_out(['ok' => true] + $out);
}

// ---------------------------------------------------------------- Contenu des pages
case 'section': { $k = (string)($_GET['k'] ?? ''); if (!$findSec($k)) fail('Section inconnue'); json_out(['ok' => true, 'data' => kv_get('c:' . $k, [])]); }
case 'section_save': {
    $sec = $findSec((string)($b['k'] ?? ''));
    if (!$sec) fail('Section inconnue');
    $data = [];
    foreach ($sec['fields'] as $f) $data[$f['k']] = clean_field($f, $b['data'][$f['k']] ?? null);
    kv_set('c:' . $sec['k'], $data);
    json_out(['ok' => true]);
}

// ---------------------------------------------------------------- Rubriques (listes)
case 'items': { $c = (string)($_GET['c'] ?? ''); if (!isset($S['collections'][$c])) fail('Rubrique inconnue'); json_out(['ok' => true, 'items' => items($c, true)]); }
case 'item_save': {
    $c = (string)($b['c'] ?? ''); $C = $S['collections'][$c] ?? null;
    if (!$C) fail('Rubrique inconnue');
    $data = [];
    foreach ($C['fields'] as $f) {
        $data[$f['k']] = clean_field($f, $b['data'][$f['k']] ?? null);
        if (!empty($f['required']) && ($data[$f['k']] === '' || $data[$f['k']] === null || $data[$f['k']] === [])) fail('Champ obligatoire : ' . $f['label']);
    }
    $id = (int)($b['_id'] ?? 0);
    $active = isset($b['active']) && !$b['active'] ? 0 : 1;
    if ($id) {
        $pdo->prepare('UPDATE wm_items SET data=?, active=?, updated=? WHERE id=? AND coll=?')->execute([json_encode($data, JSON_UNESCAPED_UNICODE), $active, time(), $id, $c]);
    } else {
        $slug = '';
        if (!empty($C['slug'])) {
            $base = slugify((string)($data[$C['title']] ?? '')) ?: $c; $slug = $base; $i = 2;
            $chk = $pdo->prepare('SELECT 1 FROM wm_items WHERE coll=? AND slug=?');
            while (true) { $chk->execute([$c, $slug]); if (!$chk->fetch()) break; $slug = $base . '-' . $i++; }
        }
        $mx = $pdo->prepare('SELECT COALESCE(MAX(sort),0)+1 FROM wm_items WHERE coll=?'); $mx->execute([$c]);
        $pdo->prepare('INSERT INTO wm_items (coll,slug,data,sort,active,updated) VALUES (?,?,?,?,?,?)')->execute([$c, $slug, json_encode($data, JSON_UNESCAPED_UNICODE), (int)$mx->fetchColumn(), $active, time()]);
    }
    json_out(['ok' => true]);
}
case 'item_delete': { $pdo->prepare('DELETE FROM wm_items WHERE id=? AND coll=?')->execute([(int)($b['_id'] ?? 0), (string)($b['c'] ?? '')]); json_out(['ok' => true]); }
case 'items_order': {
    $up = $pdo->prepare('UPDATE wm_items SET sort=? WHERE id=? AND coll=?');
    foreach ((array)($b['ids'] ?? []) as $i => $id) $up->execute([$i, (int)$id, (string)($b['c'] ?? '')]);
    json_out(['ok' => true]);
}

// ---------------------------------------------------------------- Formulaires reçus
case 'subs': {
    $f = (string)($_GET['f'] ?? ''); if (!isset($S['forms'][$f])) fail('Formulaire inconnu');
    $w = 'form=?'; $p = [$f];
    $st = (string)($_GET['status'] ?? ''); if ($st !== '') { $w .= ' AND status=?'; $p[] = $st; }
    $q = trim((string)($_GET['q'] ?? '')); if ($q !== '') { $w .= ' AND (ref LIKE ? OR data LIKE ?)'; array_push($p, "%$q%", '%' . substr(json_encode($q, JSON_UNESCAPED_UNICODE), 1, -1) . '%'); }
    $s = $pdo->prepare("SELECT id, ref, created, status, data, file_name FROM wm_subs WHERE $w ORDER BY created DESC LIMIT 500"); $s->execute($p);
    json_out(['ok' => true, 'subs' => array_map(function ($r) { $r['data'] = json_decode($r['data'], true); return $r; }, $s->fetchAll())]);
}
case 'sub': {
    $s = $pdo->prepare('SELECT * FROM wm_subs WHERE id=?'); $s->execute([(int)($_GET['id'] ?? 0)]);
    $r = $s->fetch(); if (!$r) fail('Introuvable', 404);
    $r['data'] = json_decode($r['data'], true); unset($r['file']);
    json_out(['ok' => true, 'sub' => $r]);
}
case 'sub_update': {
    $pdo->prepare('UPDATE wm_subs SET status=?, note=? WHERE id=?')->execute([(string)($b['status'] ?? 'new'), mb_substr((string)($b['note'] ?? ''), 0, 2000), (int)($b['id'] ?? 0)]);
    json_out(['ok' => true]);
}
case 'sub_delete': {
    $s = $pdo->prepare('SELECT file FROM wm_subs WHERE id=?'); $s->execute([(int)($b['id'] ?? 0)]);
    $file = $s->fetchColumn();
    if ($file) @unlink(dirname(wm_cfg()['sqlite_file']) . '/files/' . basename($file));
    $pdo->prepare('DELETE FROM wm_subs WHERE id=?')->execute([(int)($b['id'] ?? 0)]);
    json_out(['ok' => true]);
}
case 'file': {
    $s = $pdo->prepare('SELECT file, file_name FROM wm_subs WHERE id=?'); $s->execute([(int)($_GET['id'] ?? 0)]);
    $r = $s->fetch();
    $path = $r && $r['file'] ? dirname(wm_cfg()['sqlite_file']) . '/files/' . basename($r['file']) : '';
    if (!$path || !is_file($path)) { http_response_code(404); exit('Fichier introuvable'); }
    header('Content-Type: application/octet-stream');
    header('Content-Disposition: attachment; filename="' . str_replace('"', '', $r['file_name'] ?: basename($path)) . '"');
    header('X-Content-Type-Options: nosniff');
    readfile($path);
    exit;
}
case 'csv': {
    $f = (string)($_GET['f'] ?? ''); $F = $S['forms'][$f] ?? null; if (!$F) fail('Formulaire inconnu');
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="' . $f . '-' . date('Y-m-d') . '.csv"');
    $o = fopen('php://output', 'w'); fwrite($o, "\xEF\xBB\xBF");
    $st = array_column($F['statuses'], 1, 0);
    fputcsv($o, array_merge(['Référence', 'Date', 'Statut'], array_map(fn($x) => $x['label'], $F['fields']), ['Questions en plus', 'Fichier joint', 'Note']), ';');
    $s = $pdo->prepare('SELECT * FROM wm_subs WHERE form=? ORDER BY created DESC'); $s->execute([$f]);
    foreach ($s as $r) {
        $d = json_decode($r['data'], true);
        fputcsv($o, array_merge([$r['ref'], date('d/m/Y H:i', (int)$r['created']), $st[$r['status']] ?? $r['status']],
            array_map(fn($x) => (!empty($x['when']) && count(array_filter(array_keys($x['when']), fn($w) => ($d[$w] ?? '') !== $x['when'][$w]))) ? '' : ($d[$x['k'] . '_label'] ?? $d[$x['k']] ?? ''), $F['fields']), [implode(' | ', array_map(fn($e) => $e[0] . ' : ' . $e[1], $d['_extra'] ?? [])), $r['file_name'] ? 'oui' : '', $r['note']]), ';');
    }
    exit;
}

// ---------------------------------------------------------------- Réglages
case 'settings_save': { if (isset($b['maquette'])) kv_set('set:maquette', (bool)$b['maquette']); json_out(['ok' => true]); }
case 'password': {
    $st = $pdo->prepare('SELECT * FROM wm_admins WHERE id=?'); $st->execute([$_SESSION['uid']]); $u = $st->fetch();
    if (!password_verify((string)($b['old'] ?? ''), $u['pass'])) fail('Mot de passe actuel incorrect');
    if (mb_strlen((string)($b['new'] ?? '')) < 8) fail('Le nouveau mot de passe doit faire au moins 8 caractères');
    $pdo->prepare('UPDATE wm_admins SET pass=? WHERE id=?')->execute([password_hash((string)$b['new'], PASSWORD_DEFAULT), $u['id']]);
    json_out(['ok' => true]);
}
case 'upload_doc': {
    if (empty($_FILES['f']) || $_FILES['f']['error'] !== UPLOAD_ERR_OK) fail("Échec de l'envoi du fichier");
    if ($_FILES['f']['size'] > 15 * 1048576) fail('Fichier trop lourd (15 Mo max)');
    $head = (string)file_get_contents($_FILES['f']['tmp_name'], false, null, 0, 5);
    if ($head !== '%PDF-') fail('Format accepté : PDF');
    $dir = dirname(__DIR__) . '/uploads/docs';
    if (!is_dir($dir)) { mkdir($dir, 0755, true); @file_put_contents("$dir/index.html", ''); }
    $base = substr(slugify(pathinfo((string)$_FILES['f']['name'], PATHINFO_FILENAME)) ?: 'document', 0, 50);
    $name = $base . '-' . bin2hex(random_bytes(3)) . '.pdf';
    if (!move_uploaded_file($_FILES['f']['tmp_name'], "$dir/$name")) fail("Échec de l'enregistrement");
    json_out(['ok' => true, 'path' => "uploads/docs/$name"]);
}
case 'upload': {
    if (empty($_FILES['f']) || $_FILES['f']['error'] !== UPLOAD_ERR_OK) fail("Échec de l'envoi de l'image");
    if ($_FILES['f']['size'] > 10 * 1048576) fail('Image trop lourde (10 Mo max)');
    $info = @getimagesize($_FILES['f']['tmp_name']);
    $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
    if (!$info || !isset($types[$info[2]])) fail('Format accepté : JPG, PNG ou WEBP');
    $dir = dirname(__DIR__) . '/uploads';
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    $name = date('ymd') . '-' . bin2hex(random_bytes(5));
    $saved = null;
    if (function_exists('imagecreatefromstring') && function_exists('imagewebp')) {
        $src = @imagecreatefromstring(file_get_contents($_FILES['f']['tmp_name']));
        if ($src) {
            [$w, $h] = [imagesx($src), imagesy($src)];
            $r = min(1, 1800 / max($w, $h));
            $dst = imagecreatetruecolor((int)round($w * $r), (int)round($h * $r));
            imagealphablending($dst, false); imagesavealpha($dst, true);
            imagecopyresampled($dst, $src, 0, 0, 0, 0, imagesx($dst), imagesy($dst), $w, $h);
            if (imagewebp($dst, "$dir/$name.webp", 82)) $saved = "$name.webp";
        }
    }
    if (!$saved) { $saved = "$name." . $types[$info[2]]; move_uploaded_file($_FILES['f']['tmp_name'], "$dir/$saved"); }
    json_out(['ok' => true, 'path' => "uploads/$saved"]);
}
default: fail('Action inconnue', 404);
}
