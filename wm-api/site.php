<?php

/** Lien vidéo (YouTube, Facebook, Vimeo) -> lecteur intégré. Tout autre lien est ignoré. */
function wm_video(string $url): ?array {
    $url = trim($url);
    if ($url === '' || !preg_match('~^https?://~i', $url)) return null;
    $host = strtolower(preg_replace('/^(www\.|m\.|web\.)/', '', (string)parse_url($url, PHP_URL_HOST)));
    if (in_array($host, ['youtube.com', 'youtu.be', 'youtube-nocookie.com'], true)
        && preg_match('~(?:youtu\.be/|v=|embed/|shorts/|live/)([A-Za-z0-9_-]{11})~', $url, $m))
        return ['src' => 'https://www.youtube-nocookie.com/embed/' . $m[1] . '?autoplay=1&rel=0', 'thumb' => 'https://i.ytimg.com/vi/' . $m[1] . '/hqdefault.jpg', 'kind' => 'youtube'];
    if (in_array($host, ['facebook.com', 'fb.watch'], true))
        return ['src' => 'https://www.facebook.com/plugins/video.php?autoplay=1&show_text=false&href=' . rawurlencode($url), 'thumb' => '', 'kind' => 'facebook'];
    if (in_array($host, ['vimeo.com', 'player.vimeo.com'], true) && preg_match('~vimeo\.com/(?:video/)?(\d{5,12})~', $url, $m))
        return ['src' => 'https://player.vimeo.com/video/' . $m[1] . '?autoplay=1', 'thumb' => '', 'kind' => 'vimeo'];
    return null;
}

/** Ajouts ponctuels aux sites déjà en ligne (exécutés une seule fois). */
function wm_site_migrate(): void {
    if (!kv_get('m:live1')) { kv_set('set:maquette', false); kv_set('m:live1', 1); } // site payé : mise en production, plus de filigrane
    wm_site_migrate2();
    if (kv_get('m:videos1')) return;
    $menu = kv_get('c:_menu', ['items' => []]);
    $urls = array_column($menu['items'] ?? [], 'url');
    if (!in_array('videos.html', $urls, true)) {
        $pos = array_search('index.html#galerie', $urls, true);
        $pos = $pos === false ? max(0, count($urls) - 1) : $pos + 1;
        array_splice($menu['items'], $pos, 0, [['label' => 'Vidéos', 'url' => 'videos.html', 'btn' => false, 'cls' => '']]);
        kv_set('c:_menu', $menu);
    }
    if (!kv_get('c:videos_page')) kv_set('c:videos_page', ['titre' => 'Nos *vidéos*', 'texte' => 'Conférences, ateliers et temps forts de nos événements, en vidéo.', 'vide' => 'Les vidéos de nos congrès et ateliers seront publiées ici très prochainement.']);
    kv_set('m:videos1', 1);
}
function wm_site_migrate2(): void {
    if (kv_get('m:programme1')) return;
    $menu = kv_get('c:_menu', ['items' => []]);
    $urls = array_column($menu['items'] ?? [], 'url');
    if (!in_array('programme.html', $urls, true)) {
        $pos = array_search('evenements.html', $urls, true);
        $pos = $pos === false ? 1 : $pos + 1;
        array_splice($menu['items'], $pos, 0, [['label' => 'Programme', 'url' => 'programme.html', 'btn' => false, 'cls' => '']]);
        kv_set('c:_menu', $menu);
    }
    if (!kv_get('c:programme_page')) kv_set('c:programme_page', ['titre' => 'Le *programme*', 'texte' => 'Déroulé des sessions, horaires et intervenants de nos événements.', 'vide' => 'Le programme détaillé sera publié ici très prochainement.']);
    kv_set('m:programme1', 1);
}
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
    // Vidéos : rubrique + vidéos ajoutées dans chaque événement
    $all = []; $evs = [];
    foreach ($d['l']['evenements'] as $e) $evs[$e['id']] = $e;
    foreach ($d['l']['videos'] ?? [] as $v) {
        $p = wm_video((string)($v['lien'] ?? '')); if (!$p) continue;
        $ev = $evs[$v['evenement'] ?? ''] ?? null;
        $all[] = $p + ['titre' => $v['titre'] ?? '', 'description' => $v['description'] ?? '', 'ev' => $ev['id'] ?? '', 'ev_titre' => $ev['court'] ?? '', 'ev_date' => $ev['d_pill'] ?? ''];
    }
    foreach ($d['l']['evenements'] as &$e) {
        $n = 0;
        foreach ((array)($e['videos'] ?? []) as $u) { $p = wm_video((string)$u); if (!$p) continue; $n++; $all[] = $p + ['titre' => $e['court'] . (count((array)$e['videos']) > 1 ? ' — vidéo ' . $n : ''), 'description' => '', 'ev' => $e['id'], 'ev_titre' => $e['court'], 'ev_date' => $e['d_pill']]; }
        // Programme : lignes regroupées par jour + PDF
        $days = [];
        foreach ((array)($e['programme'] ?? []) as $r) {
            if (trim(($r['titre'] ?? '') . ($r['heure'] ?? '')) === '') continue;
            $j = trim((string)($r['jour'] ?? ''));
            if (!$days || end($days)['jour'] !== $j) $days[] = ['jour' => $j, 'items' => []];
            $days[count($days) - 1]['items'][] = ['heure' => trim((string)($r['heure'] ?? '')), 'titre' => trim((string)($r['titre'] ?? '')), 'intervenant' => trim((string)($r['intervenant'] ?? ''))];
        }
        $e['prog_days'] = $days;
        $e['prog_pdf'] = (string)($e['programme_pdf'] ?? '');
        $e['has_prog'] = (bool)$days || $e['prog_pdf'] !== '';
        unset($e['programme'], $e['programme_pdf']);
        $e['vids_count'] = count(array_filter($all, fn($x) => $x['ev'] === $e['id']));
        $e['has_vids'] = $e['vids_count'] > 0;
        unset($e['videos']);
    }
    unset($e);
    foreach ($all as $i => &$v) { $v['n'] = $i; $v['has_thumb'] = $v['thumb'] !== ''; }
    unset($v);
    $d['l']['videos_all'] = $all;
    $d['l']['prog_events'] = array_values(array_filter($d['l']['evenements'], fn($e) => $e['has_prog']));
    $d['c']['prog_count'] = count($d['l']['prog_events']);
    $d['c']['videos_count'] = count($all);
    unset($d['l']['videos']);
    $col = ['bile' => '#3a9b68', 'pancreas' => '#d6a92b', 'foie' => '#b24a2a'];
    foreach ($d['l']['themes'] as $i => &$t) { $t['n'] = str_pad((string)($i + 1), 2, '0', STR_PAD_LEFT); $t['couleur'] = $col[$t['organe']] ?? '#3a9b68'; }
    unset($t);
    $d['c']['themes_count'] = count($d['l']['themes']);
}

/** Questions en plus du formulaire d'inscription : d'abord celles de la page Inscription, puis celles de l'événement. */
function wm_extra_questions(string $form, string $ev): array {
    if ($form !== 'inscription') return [];
    $rows = (array)((kv_get('c:inscription_page', []) ?: [])['questions'] ?? []);
    if ($ev !== '') foreach (items('evenements') as $it) if ($it['id'] === $ev) $rows = array_merge($rows, (array)($it['questions'] ?? []));
    $out = [];
    foreach ($rows as $r) {
        $q = trim((string)($r['q'] ?? '')); if ($q === '') continue;
        $choix = array_values(array_filter(array_map('trim', explode(';', (string)($r['choix'] ?? ''))), 'strlen'));
        $t = trim((string)($r['t'] ?? ''));
        if ($choix && !in_array($t, ['choix', 'oui', 'long', 'nombre', 'date'], true)) $t = 'choix';
        $out[] = ['q' => $q, 't' => $t !== '' ? $t : 'texte', 'choix' => $choix, 'req' => in_array(mb_strtolower(trim((string)($r['req'] ?? ''))), ['oui', 'yes'], true)];
    }
    return $out;
}
