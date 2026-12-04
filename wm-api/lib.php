<?php
// Webminds Admin (vitrine) — noyau générique piloté par schema.json
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');

function wm_cfg(): array { static $c = null; return $c ??= require __DIR__ . '/config.php'; }
function wm_schema(): array { static $s = null; return $s ??= json_decode(file_get_contents(__DIR__ . '/schema.json'), true); }
function is_mysql(): bool { return wm_cfg()['driver'] === 'mysql'; }

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = wm_cfg();
    if ($c['driver'] === 'mysql') {
        $pdo = new PDO("mysql:host={$c['mysql_host']};dbname={$c['mysql_db']};charset=utf8mb4", $c['mysql_user'], $c['mysql_pass']);
    } else {
        $dir = dirname($c['sqlite_file']);
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $pdo = new PDO('sqlite:' . $c['sqlite_file']);
        $pdo->exec('PRAGMA journal_mode = WAL');
    }
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    wm_install($pdo);
    return $pdo;
}

function wm_install(PDO $pdo): void {
    try { $pdo->query('SELECT 1 FROM wm_kv LIMIT 1'); return; } catch (Throwable $e) {}
    $ai = is_mysql() ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $t = is_mysql() ? 'MEDIUMTEXT' : 'TEXT';
    $e = is_mysql() ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
    foreach ([
        "CREATE TABLE wm_kv (k VARCHAR(64) PRIMARY KEY, v $t)$e",
        "CREATE TABLE wm_items (id $ai, coll VARCHAR(40), slug VARCHAR(80), data $t, sort INT DEFAULT 0, active INT DEFAULT 1, updated INT)$e",
        "CREATE TABLE wm_subs (id $ai, form VARCHAR(40), ref VARCHAR(40), created INT, status VARCHAR(20), data $t, file VARCHAR(255), file_name VARCHAR(255), note $t)$e",
        "CREATE TABLE wm_admins (id $ai, username VARCHAR(64) UNIQUE, pass VARCHAR(255))$e",
        "CREATE INDEX wm_items_coll ON wm_items(coll)",
        "CREATE INDEX wm_subs_form ON wm_subs(form)",
    ] as $q) $pdo->exec($q);
    $seed = json_decode(@file_get_contents(__DIR__ . '/seed.json') ?: '{}', true) ?: [];
    $pdo->beginTransaction();
    $kv = $pdo->prepare('INSERT INTO wm_kv (k,v) VALUES (?,?)');
    foreach (($seed['content'] ?? []) as $k => $v) $kv->execute(['c:' . $k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
    $kv->execute(['set:maquette', 'true']);
    $it = $pdo->prepare('INSERT INTO wm_items (coll,slug,data,sort,active,updated) VALUES (?,?,?,?,1,?)');
    foreach (($seed['items'] ?? []) as $coll => $rows)
        foreach ($rows as $i => $r) { $slug = $r['_slug'] ?? ''; unset($r['_slug']); $it->execute([$coll, $slug, json_encode($r, JSON_UNESCAPED_UNICODE), $i, time()]); }
    $c = wm_cfg();
    $pdo->prepare('INSERT INTO wm_admins (username,pass) VALUES (?,?)')->execute([$c['admin_user'], password_hash($c['admin_pass'], PASSWORD_DEFAULT)]);
    $pdo->commit();
}

function kv_get(string $k, $def = null) {
    $s = db()->prepare('SELECT v FROM wm_kv WHERE k=?'); $s->execute([$k]);
    $v = $s->fetchColumn();
    return $v === false ? $def : json_decode($v, true);
}
function kv_set(string $k, $v): void {
    db()->prepare('DELETE FROM wm_kv WHERE k=?')->execute([$k]);
    db()->prepare('INSERT INTO wm_kv (k,v) VALUES (?,?)')->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
}

function items(string $coll, bool $all = false): array {
    $s = db()->prepare('SELECT * FROM wm_items WHERE coll=?' . ($all ? '' : ' AND active=1') . ' ORDER BY sort, id');
    $s->execute([$coll]);
    $out = [];
    foreach ($s as $r) { $d = json_decode($r['data'], true) ?: []; $d['id'] = $r['slug'] ?: (string)$r['id']; $d['_id'] = (int)$r['id']; $d['_active'] = (int)$r['active']; $out[] = $d; }
    return $out;
}

/** Données publiques du site : contenus des sections + rubriques. */
function public_content(): array {
    $S = wm_schema();
    $c = [];
    foreach ($S['pages'] as $p) foreach ($p['sections'] as $sec) $c[$sec['k']] = kv_get('c:' . $sec['k'], []);
    $l = [];
    foreach ($S['collections'] as $k => $_) $l[$k] = array_map(function ($it) { unset($it['_id'], $it['_active']); return $it; }, items($k));
    $out = ['c' => $c, 'l' => $l, 'set' => ['maquette' => (bool)kv_get('set:maquette', true)]];
    if (is_file(__DIR__ . '/site.php')) { require_once __DIR__ . '/site.php'; if (function_exists('wm_site_compute')) wm_site_compute($out); }
    return $out;
}

function slugify(string $s): string {
    $s = strtolower(trim(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s));
    return trim(preg_replace('/[^a-z0-9]+/', '-', $s), '-');
}

function json_out($d, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($d, JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(string $m, int $code = 400): void { json_out(['ok' => false, 'error' => $m], $code); }
function body(): array { $d = json_decode(file_get_contents('php://input') ?: '[]', true); return is_array($d) ? $d : []; }

/** Nettoie une valeur selon le type de champ du schéma. */
function clean_field(array $f, $v) {
    $t = $f['type'] ?? 'text';
    switch ($t) {
        case 'number': return $v === '' || $v === null ? null : $v + 0;
        case 'bool': return (bool)$v;
        case 'list': return array_values(array_filter(array_map(fn($x) => mb_substr(trim((string)$x), 0, 500), (array)$v), fn($x) => $x !== ''));
        case 'images': return array_values(array_filter(array_map('strval', (array)$v)));
        case 'rows':
            $out = [];
            foreach ((array)$v as $row) {
                $r = [];
                foreach ($f['fields'] as $sf) $r[$sf['k']] = clean_field($sf, $row[$sf['k']] ?? '');
                if (implode('', array_map(fn($x) => is_array($x) ? json_encode($x) : (string)$x, $r)) !== '') $out[] = $r;
            }
            return $out;
        case 'select': $vals = array_map(fn($o) => is_array($o) ? (string)$o[0] : (string)$o, $f['options'] ?? []); return in_array((string)$v, $vals, true) ? (string)$v : ($vals[0] ?? '');
        default: return mb_substr(trim((string)$v), 0, ($t === 'textarea' || $t === 'rich') ? 5000 : 1000);
    }
}
