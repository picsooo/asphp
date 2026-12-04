<?php
// Contenu du site chargé par chaque page (window.WM)
require __DIR__ . '/lib.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-store');
try {
    $d = public_content();
    $d['api'] = true;
    echo 'window.WM=' . json_encode($d, JSON_UNESCAPED_UNICODE) . ';';
} catch (Throwable $e) {
    error_log('WM content: ' . $e->getMessage());
    echo '/* contenu indisponible */';
}
