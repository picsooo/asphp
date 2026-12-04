<?php
// Calculs propres au site ASPHP (libellés des événements, couleurs des thématiques)
function wm_site_compute(array &$d): void {
    $mois = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    $types = ['congres' => ['Congrès', 'r'], 'journee' => ['Journée', 'g'], 'atelier' => ['Atelier', 'g'], 'formation' => ['Formation', ''], 'salon' => ['Salon', '']];
    $insc = ['ouvertes' => ['Inscriptions ouvertes', "S'inscrire"], 'limitees' => ['Places limitées', 'Réserver'], 'pre' => ['Pré-inscriptions', 'Pré-inscription'], 'fermees' => ['Inscriptions fermées', '']];
    foreach ($d['l']['evenements'] as &$e) {
        $ts = !empty($e['date']) ? strtotime($e['date']) : false;
        $e['d_pill'] = $e['date_texte'] ?: ($ts ? date('d', $ts) . ' ' . $mois[(int)date('n', $ts) - 1] . ' ' . date('Y', $ts) : '');
        $e['d_box'] = $ts && !$e['date_texte'] ? date('d.m', $ts) : ($e['date_texte'] ?: '');
        $e['d_box_small'] = $ts && !$e['date_texte'] ? date('Y', $ts) . ($e['lieu'] ? ' · ' . preg_replace('/^.*,\s*/', '', $e['lieu']) : '') : 'Dates à venir';
        $e['d_long'] = $ts ? (int)date('j', $ts) . ' ' . ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][(int)date('n', $ts) - 1] . ' ' . date('Y', $ts) : ($e['date_texte'] ?: '');
        [$e['type_label'], $e['pill']] = $types[$e['type']] ?? ['Événement', ''];
        $done = $e['statut'] === 'realise';
        $e['done'] = $done;
        $e['status_label'] = $done ? 'Réalisé' : ($insc[$e['inscriptions']][0] ?? '');
        $e['cta'] = $done ? '' : ($insc[$e['inscriptions']][1] ?? '');
        $e['can_register'] = !$done && ($e['inscriptions'] ?? '') !== 'fermees';
        $e['court'] = $e['titre_court'] ?: $e['titre'];
        $e['link'] = $e['can_register'] ? 'inscription.html?ev=' . rawurlencode($e['id']) : 'evenements.html';
        $e['cats'] = $e['statut'] . ' ' . (in_array($e['type'], ['congres', 'journee']) ? 'congres' : (in_array($e['type'], ['atelier', 'formation']) ? 'atelier' : ''));
        $e['choice_label'] = $e['titre'] . ' — ' . ($ts ? date('d/m/Y', $ts) : $e['date_texte']);
        $e['choice_small'] = $e['d_long'] . ($e['lieu'] ? ' · ' . $e['lieu'] : '') . ($e['inscriptions'] === 'limitees' ? ' · places limitées' : ($e['inscriptions'] === 'pre' ? ' · pré-inscription' : ''));
    }
    unset($e);
    $col = ['bile' => '#3a9b68', 'pancreas' => '#d6a92b', 'foie' => '#b24a2a'];
    foreach ($d['l']['themes'] as $i => &$t) { $t['n'] = str_pad((string)($i + 1), 2, '0', STR_PAD_LEFT); $t['couleur'] = $col[$t['organe']] ?? '#3a9b68'; }
    unset($t);
    $d['c']['themes_count'] = count($d['l']['themes']);
}
