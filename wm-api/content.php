<?php
// Contenu du site chargé par chaque page (window.WM)
require __DIR__ . '/lib.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-store');
try {
    $d = public_content();
    $d['api'] = true;
    if (isset($_GET['page'])) $d['page'] = cms_one('pages', (string)$_GET['page']);
    if (isset($_GET['post'])) $d['post'] = cms_one('posts', (string)$_GET['post']);
    echo 'window.WM=' . json_encode($d, JSON_UNESCAPED_UNICODE) . ';';
} catch (Throwable $e) {
    error_log('WM content: ' . $e->getMessage());
    echo '/* contenu indisponible */';
}
