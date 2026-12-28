<?php
// Settings for the Infinite Arcana server. The real copy is called
// infinite-arcana-config.php and goes in the hosting account's home folder,
// above every web folder. Never commit it: it holds the database password.
return [
  'db_host' => 'localhost',
  'db_name' => 'CPANELUSER_arcana', // cPanel puts your account name in front of both
  'db_user' => 'CPANELUSER_arcana',
  'db_pass' => 'the password you gave that database user',

  // Where the game is played. No folder, and no slash at the end.
  'origins' => ['https://tehbillis.github.io', 'https://infinitearcana.williamgreen.dev'],

  // Any long random text. It keeps visitors' addresses unreadable.
  'salt' => 'replace this with long random text',

  // The hash of the key that lets tools/server.js read the play data.
  'read_hash' => '',
];
