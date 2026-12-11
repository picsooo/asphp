<?php
// Réception des formulaires du site (inscriptions, contact…) définis dans schema.json
require __DIR__ . '/lib.php';
// Le domaine asphp-constantine.asso.dz passe par un relais (Vercel) : les inscriptions sont envoyées directement ici
$o = $_SERVER['HTTP_ORIGIN'] ?? '';
if (preg_match('~^https://((www\.)?asphp-constantine\.asso\.dz|asphp\.vercel\.app)$~', $o)) { header('Access-Control-Allow-Origin: ' . $o); header('Vary: Origin'); }
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { header('Access-Control-Allow-Methods: POST'); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Méthode non autorisée', 405);

$dir = dirname(wm_cfg()['sqlite_file']);
if (!is_dir($dir)) mkdir($dir, 0755, true);
$rl = $dir . '/rl_' . md5($_SERVER['REMOTE_ADDR'] ?? 'x') . '.json';
$hits = array_filter(json_decode((string)@file_get_contents($rl), true) ?: [], fn($t) => $t > time() - 600);
if (count($hits) >= 10) fail('Trop d\'envois, réessayez dans quelques minutes.', 429);

$S = wm_schema();
$name = (string)($_POST['_form'] ?? '');
$F = $S['forms'][$name] ?? null;
if (!$F) fail('Formulaire inconnu');
if (!empty($_POST['_hp'])) json_out(['ok' => true, 'ref' => '—']); // anti-robot (champ caché)

$data = [];
foreach ($F['fields'] as $f) {
    // Champ réservé à un cas (ex. Thème/Format pour les communicants) : ignoré sinon
    if (!empty($f['when'])) foreach ($f['when'] as $ik => $iv) if ((string)($_POST[$ik] ?? '') !== (string)$iv) continue 2;
    $v = trim((string)($_POST[$f['k']] ?? ''));
    $need = !empty($f['required']);
    if ($need && !empty($f['if'])) foreach ($f['if'] as $ik => $iv) if ((string)($_POST[$ik] ?? '') !== (string)$iv) $need = false;
    if ($need && $v === '') fail('Champ obligatoire : ' . $f['label']);
    if ($v !== '' && ($f['type'] ?? '') === 'email' && !filter_var($v, FILTER_VALIDATE_EMAIL)) fail('E-mail invalide');
    if ($v !== '' && ($f['type'] ?? '') === 'tel' && !preg_match('/^\+?[0-9 .\-]{8,20}$/', $v)) fail('Téléphone invalide');
    if (($f['type'] ?? '') === 'ref' && $v !== '') {
        $ok = false;
        foreach (items($f['coll']) as $it) if ($it['id'] === $v) {
            $ok = true; $data[$f['k'] . '_label'] = $it[$f['label_field'] ?? 'titre'] ?? $v;
            if ($f['coll'] === 'evenements' && (($it['statut'] ?? '') === 'realise' || ($it['inscriptions'] ?? '') === 'fermees')) fail('Les inscriptions pour cet événement sont clôturées.');
        }
        if (!$ok) fail('Choix invalide : ' . $f['label']);
    }
    $data[$f['k']] = mb_substr($v, 0, 2000);
}

// Questions en plus (réglées dans l'admin : page Inscription + fiche de l'événement)
if (is_file(__DIR__ . '/site.php')) { require_once __DIR__ . '/site.php'; }
if (function_exists('wm_extra_questions')) {
    $extra = [];
    foreach (wm_extra_questions($name, (string)($data['ev'] ?? '')) as $i => $q) {
        $v = trim((string)($_POST['x_' . $i] ?? ''));
        if ($q['req'] && $v === '') fail('Champ obligatoire : ' . $q['q']);
        if ($v !== '' && $q['t'] === 'choix' && $q['choix'] && !in_array($v, $q['choix'], true)) fail('Choix invalide : ' . $q['q']);
        if ($v !== '') $extra[] = [$q['q'], mb_substr($v, 0, 2000)];
    }
    if ($extra) $data['_extra'] = $extra;
}

$file = null; $fileName = null;
if (!empty($F['file']) && !empty($_FILES[$F['file']['k']]) && $_FILES[$F['file']['k']]['error'] !== UPLOAD_ERR_NO_FILE) {
    $u = $_FILES[$F['file']['k']];
    if ($u['error'] !== UPLOAD_ERR_OK) fail("Échec de l'envoi du fichier");
    if ($u['size'] > ($F['file']['max_mb'] ?? 5) * 1048576) fail('Fichier trop lourd (' . ($F['file']['max_mb'] ?? 5) . ' Mo max)');
    $ext = strtolower(pathinfo($u['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $F['file']['types'], true)) fail('Format de fichier non accepté (' . implode(', ', $F['file']['types']) . ')');
    $fdir = $dir . '/files';
    if (!is_dir($fdir)) mkdir($fdir, 0755, true);
    $file = date('ymd') . '-' . bin2hex(random_bytes(6)) . '.' . $ext;
    if (!move_uploaded_file($u['tmp_name'], "$fdir/$file")) fail("Échec de l'enregistrement du fichier");
    $fileName = mb_substr(basename($u['name']), 0, 200);
}

$pdo = db();
$chk = $pdo->prepare('SELECT 1 FROM wm_subs WHERE ref=?');
do { $ref = ($F['ref_prefix'] ?? 'REF-') . random_int(1000, 9999); $chk->execute([$ref]); } while ($chk->fetch());
$pdo->prepare('INSERT INTO wm_subs (form,ref,created,status,data,file,file_name,note) VALUES (?,?,?,?,?,?,?,\'\')')
    ->execute([$name, $ref, time(), $F['statuses'][0][0] ?? 'new', json_encode($data, JSON_UNESCAPED_UNICODE), $file, $fileName]);
$hits[] = time();
@file_put_contents($rl, json_encode(array_values($hits)));
json_out(['ok' => true, 'ref' => $ref]);
