<?php
// ================= CONFIGURATION (Webminds Admin) =================
// 'sqlite' : aucune configuration (un fichier dans wm-api/data)
// 'mysql'  : remplir les 4 lignes MySQL (hébergement du client)
return [
    'driver'      => 'sqlite',
    'sqlite_file' => __DIR__ . '/data/.ht.site.sqlite',
    'mysql_host'  => 'localhost',
    'mysql_db'    => '',
    'mysql_user'  => '',
    'mysql_pass'  => '',
    // Compte créé au premier lancement (à changer ensuite dans Réglages)
    'admin_user'  => 'admin',
    'admin_pass'  => 'Asphp@2026',
];
