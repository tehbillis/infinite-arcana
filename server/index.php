<?php
// The Infinite Arcana server: anonymous play data, and playing together.
//
// The game sends POST requests to ?r=<route> with JSON as plain text, so
// browsers skip the extra permission request. Replies are JSON:
// { "ok": true, ... } or { "ok": false, "error": "<code>" }.
//
// Settings are read from infinite-arcana-config.php in a folder above this
// one, out of reach of the web. Runs on PHP 7.4 and later.
declare(strict_types=1);

const EMBLEMS = [
  'crystal', 'mushroom', 'potion', 'moon', 'prism', 'comet', 'cat', 'owl',
  // Familiars (js/economy/familiars.js).
  'silver', 'midnight', 'winter', 'red', 'arctic', 'fennec', 'kitsune', 'stag', 'moonStag', 'fawn',
  'moose', 'ram', 'goat', 'highland', 'bear', 'badger', 'raccoon', 'redPanda', 'otter', 'hedgehog',
  'squirrel', 'hare', 'mouse', 'panther', 'lynx', 'tiger', 'lion', 'snow', 'ginger', 'snowy',
  'raven', 'falcon', 'peacock', 'swan', 'robin', 'bat', 'moth', 'spider', 'toad', 'snake',
  'salamander', 'tortoise', 'axolotl', 'octopus', 'snail', 'slug',
  'platypus', 'sasquatch', 'yeti', 'mothman', 'jersey', 'hodag', 'chupacabra', 'visitor', 'crawlers', 'squonk',
  'nessie', 'nessieNap', 'dreamer', 'broth', 'starCaller',
  'dragon', 'unicorn', 'phoenix', 'jackalope', 'cerberus',
];
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0, O, 1 or I to mix up
const BOARD_SIZE = 50;
const MAX_CIRCLES = 10;
const MAX_MEMBERS = 30;
// What can be raced for, and the most a week can believably hold.
const SCORES = ['stars' => 3000, 'wins' => 5000, 'moons' => 500, 'weekly' => 50000000, 'daily' => 50000000, 'gathered' => 500000];
const CHARMS = ['life', 'athame', 'broom', 'cauldron', 'moonCharm', 'wands', 'quill']; // what friends can send, one a day to each; quill only until every copy of the game is past save version 13
const CHARM_DAYS = 14; // how long one waits to be taken
const BATCH = ['attempts' => 50, 'counts' => 200, 'errors' => 20];
const VIEWS = ['play_log', 'level_summary', 'stardust_sources', 'feature_use', 'player_summary', 'error_summary'];
const PAGE = 5000;
const WEEKLY = "(SELECT value FROM scores WHERE racer_id = r.id AND period = ? AND what = 'weekly')"; // r's best on the week's one board

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$config = load_config();
if ($config === null) fail(503, 'setup');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
header('Vary: Origin');
if (in_array($origin, $config['origins'] ?? [], true)) header("Access-Control-Allow-Origin: $origin");
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($method === 'OPTIONS') { http_response_code(204); exit; }
$route = is_string($_GET['r'] ?? null) ? $_GET['r'] : 'ping';
if ($method !== 'POST' && $route !== 'ping') fail(405, 'post_only'); // ping also opens in a browser

$raw = $method === 'POST' ? (string) file_get_contents('php://input', false, null, 0, 65537) : '';
if (strlen($raw) > 65536) fail(413, 'too_big');
$in = $raw === '' ? [] : json_decode($raw, true);
if (!is_array($in)) fail(400, 'bad_json');

try {
  $db = new PDO("mysql:host={$config['db_host']};dbname={$config['db_name']};charset=utf8mb4", $config['db_user'], $config['db_pass'],
    [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, PDO::ATTR_EMULATE_PREPARES => false]);
  limit('all', 240, 60);
  answer($route, $in);
} catch (PDOException $e) {
  error_log('Infinite Arcana: ' . $e->getMessage());
  fail(503, 'database');
}

function answer(string $route, array $in): void {
  global $config;
  switch ($route) {
    case 'ping':
      foreach (['racers', 'scores', 'circles', 'players', 'attempts', 'charms', 'rivals'] as $table) run("SELECT 1 FROM $table LIMIT 1");
      reply(['game' => 'Infinite Arcana', 'version' => 1, 'week' => gmdate('o-\WW')]);

    // ---- Play data ----
    case 'played':
      limit('played', 120, 3600);
      $anon = anon($in['anon'] ?? null);
      $lists = [];
      foreach (BATCH as $kind => $most) {
        $list = $in[$kind] ?? [];
        if (!is_array($list) || count($list) > $most) fail(400, 'bad_data');
        $lists[$kind] = array_filter($list, 'is_array');
      }
      $p = is_array($in['player'] ?? null) ? $in['player'] : [];
      run('INSERT INTO players (anon, level, stars, stardust, powerups, theme, device, installed, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE last_seen = NOW(), level = VALUES(level), stars = VALUES(stars), stardust = VALUES(stardust),
          powerups = VALUES(powerups), theme = VALUES(theme), device = VALUES(device), installed = VALUES(installed), version = VALUES(version)',
        [$anon, max(1, whole($p, 'level', 100000)), whole($p, 'stars', 300000), whole($p, 'stardust', 100000000), whole($p, 'powerups', 1000000),
          text($p, 'theme', 12), text($p, 'device', 40), empty($p['installed']) ? 0 : 1, text($p, 'version', 12)]);
      $saved = 0;
      foreach ($lists['attempts'] as $a) $saved += save_attempt($anon, $a);
      foreach ($lists['counts'] as $c) $saved += save_count($anon, $c);
      foreach ($lists['errors'] as $e) $saved += save_error($e);
      reply(['saved' => $saved]);

    case 'forget_played': // knowing the random id is the permission
      limit('forget_played', 30, 3600);
      run('DELETE FROM players WHERE anon = ?', [anon($in['anon'] ?? null)]);
      reply();

    case 'read': // the views, for whoever holds the read key
      limit('read', 120, 3600);
      $hash = (string) ($config['read_hash'] ?? '');
      if (strlen($hash) !== 64 || !is_string($in['key'] ?? null) || !hash_equals($hash, hash('sha256', $in['key']))) fail(403, 'bad_key');
      if (!in_array($in['view'] ?? '', VIEWS, true)) fail(400, 'bad_view');
      $order = $in['view'] === 'play_log' ? ' ORDER BY played_at, player, level, attempt, score' : '';
      $rows = run("SELECT * FROM {$in['view']}$order LIMIT " . PAGE . ' OFFSET ' . whole($in, 'offset', 100000000))->fetchAll();
      reply(['rows' => $rows, 'more' => count($rows) === PAGE]);

    // ---- Playing together ----
    case 'join':
      limit('join', 30, 3600);
      $key = bin2hex(random_bytes(24));
      run('INSERT INTO racers (key_hash, name, emblem, on_global) VALUES (?, ?, ?, ?)', [hash('sha256', $key), name($in['name'] ?? null, 16), emblem($in['emblem'] ?? null), empty($in['global']) ? 0 : 1]);
      reply(['id' => (int) $GLOBALS['db']->lastInsertId(), 'key' => $key]);

    case 'send': // this racer's numbers, which only grow within a period
      $me = racer($in);
      $period = period($in['period'] ?? null);
      $scores = is_array($in['scores'] ?? null) ? $in['scores'] : [];
      foreach ($scores as $what => $value) {
        if (!isset(SCORES[$what]) || !is_int($value) || $value < 0 || $value > SCORES[$what]) fail(400, 'bad_score');
      }
      foreach ($scores as $what => $value) {
        run('INSERT INTO scores (racer_id, period, what, value) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value = GREATEST(value, VALUES(value))', [$me['id'], $period, $what, $value]);
      }
      run('UPDATE racers SET name = ?, emblem = ?, on_global = ?, level = GREATEST(level, ?), total_stars = GREATEST(total_stars, ?), seen_at = NOW() WHERE id = ?',
        [name($in['name'] ?? $me['name'], 16), emblem($in['emblem'] ?? $me['emblem']), array_key_exists('global', $in) ? (empty($in['global']) ? 0 : 1) : $me['on_global'],
          whole($in, 'level', 100000), whole($in, 'stars', 300000), $me['id']]);
      if (isset($in['anon'])) run('UPDATE players SET racer_id = ? WHERE anon = ?', [$me['id'], anon($in['anon'])]);
      if (random_int(1, 50) === 1) tidy();
      reply();

    case 'board':
      $me = racer($in);
      $what = $in['what'] ?? '';
      if (!is_string($what) || !isset(SCORES[$what])) fail(400, 'bad_score');
      reply(board($me, period($in['period'] ?? null), $what, isset($in['last']) ? period($in['last']) : ''));

    case 'leave': // every row about this racer goes, with the circles they own
      run('DELETE FROM racers WHERE id = ?', [racer($in)['id']]);
      reply();

    case 'circles':
      $me = racer($in);
      break;

    case 'circle_peek': // what an invite leads to, before joining it
      limit('peek', 60, 3600);
      $c = circle_by_code($in['code'] ?? null);
      reply(['name' => $c['name'], 'members' => members($c['id'])]);

    case 'circle_make':
      $me = racer($in);
      if (circle_count($me) >= MAX_CIRCLES) fail(403, 'too_many_circles');
      $name = name($in['name'] ?? null, 24);
      with_code(fn($code) => run('INSERT INTO circles (code, name, owner_id) VALUES (?, ?, ?)', [$code, $name, $me['id']]));
      run('INSERT INTO circle_members (circle_id, racer_id) VALUES (?, ?)', [(int) $GLOBALS['db']->lastInsertId(), $me['id']]);
      break;

    case 'circle_join':
      $me = racer($in);
      limit('circle_join', 30, 3600);
      $c = circle_by_code($in['code'] ?? null);
      $was = run('SELECT removed FROM circle_members WHERE circle_id = ? AND racer_id = ?', [$c['id'], $me['id']])->fetch();
      if ($was && $was['removed']) fail(403, 'removed');
      if (!$was) {
        if (circle_count($me) >= MAX_CIRCLES) fail(403, 'too_many_circles');
        if (members($c['id']) >= MAX_MEMBERS) fail(403, 'circle_full');
        run('INSERT INTO circle_members (circle_id, racer_id) VALUES (?, ?)', [$c['id'], $me['id']]);
      }
      break;

    case 'circle_leave': // an owner deletes the circle instead
      $me = racer($in);
      $c = circle($in, $me);
      if ((int) $c['owner_id'] === $me['id']) fail(400, 'owner_cannot_leave');
      run('DELETE FROM circle_members WHERE circle_id = ? AND racer_id = ?', [$c['id'], $me['id']]);
      break;

    case 'circle_remove':
      $me = racer($in);
      $c = owned($in, $me);
      if (($in['racer'] ?? null) === $me['id']) fail(400, 'bad_member');
      run('UPDATE circle_members SET removed = 1 WHERE circle_id = ? AND racer_id = ?', [$c['id'], whole($in, 'racer', 4294967295)]);
      break;

    case 'circle_new_code': // the old invite stops working
      $me = racer($in);
      $c = owned($in, $me);
      with_code(fn($code) => run('UPDATE circles SET code = ? WHERE id = ?', [$code, $c['id']]));
      break;

    case 'circle_delete':
      $me = racer($in);
      run('DELETE FROM circles WHERE id = ?', [owned($in, $me)['id']]);
      break;

    case 'charms':
      reply(charms(racer($in)));

    case 'charm_send':
      $me = racer($in);
      $to = whole($in, 'to', 4294967295);
      if (!in_array($in['what'] ?? null, CHARMS, true)) fail(400, 'bad_charm');
      if ($to === $me['id'] || !share_circle($me['id'], $to)) fail(403, 'not_friends');
      if (!run('INSERT IGNORE INTO charms (from_id, to_id, day, what) VALUES (?, ?, UTC_DATE(), ?)', [$me['id'], $to, $in['what']])->rowCount()) fail(409, 'already_sent');
      reply(charms($me));

    case 'charm_take': // only its own; twice changes nothing
      $me = racer($in);
      run('UPDATE charms SET taken = 1 WHERE id = ? AND to_id = ?', [whole($in, 'charm', 4294967295), $me['id']]);
      reply(charms($me));

    case 'duel': // whom this racer is up against this week; `rival` picks someone
      $me = racer($in);
      $period = period($in['period'] ?? null);
      if (isset($in['rival'])) {
        $rival = whole($in, 'rival', 4294967295);
        if (!rival($me, $rival, $period)) fail(404, 'no_rival');
        set_rival($me, $period, $rival, 1);
      }
      $skip = array_slice(array_values(array_filter(is_array($in['skip'] ?? null) ? $in['skip'] : [], 'is_int')), 0, 100);
      reply(duel($me, $period, isset($in['last']) ? period($in['last']) : '', $skip));

    default:
      fail(404, 'no_route');
  }
  reply(['circles' => circles($me, period($in['period'] ?? null), isset($in['last']) ? period($in['last']) : '')]);
}

// ---------- Play data ----------

function save_attempt(string $anon, array $a): int {
  $at = whole($a, 'at', 4102444800);
  $ended = $a['ended'] ?? '';
  if (!preg_match('/^[0-9a-z]{10}$/', (string) text($a, 'key', 10)) || !in_array($ended, ['won', 'lost', 'quit'], true) || $at < 1700000000) return 0;
  run('INSERT INTO attempts (anon, attempt_key, played_at, version, level, attempt, ended, replay, stars, score, moves_allowed, moves_used, moves_left, goal_done, bought, powerups, streak, gift, seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE played_at = VALUES(played_at), ended = VALUES(ended), stars = VALUES(stars), score = VALUES(score), moves_used = VALUES(moves_used),
      moves_left = VALUES(moves_left), goal_done = VALUES(goal_done), bought = VALUES(bought), powerups = VALUES(powerups), seconds = VALUES(seconds)',
    [$anon, $a['key'], gmdate('Y-m-d H:i:s', $at), text($a, 'version', 12), whole($a, 'level', 100000), whole($a, 'attempt', 65535), $ended, empty($a['replay']) ? 0 : 1,
      whole($a, 'stars', 3), whole($a, 'score', 50000000), whole($a, 'allowed', 999), whole($a, 'used', 9999), whole($a, 'left', 9999), whole($a, 'done', 100),
      whole($a, 'bought', 255), whole($a, 'powerups', 9999), whole($a, 'streak', 65535), text($a, 'gift', 12), whole($a, 'seconds', 86400)]);
  return 1;
}

// A day's totals arrive whole and only grow, so sending one twice changes nothing.
function save_count(string $anon, array $c): int {
  $day = $c['day'] ?? '';
  if (!is_string($day) || !preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $day, $d) || !checkdate((int) $d[2], (int) $d[3], (int) $d[1])) return 0;
  $what = text($c, 'what', 40);
  if (!in_array($c['kind'] ?? '', ['earn', 'spend', 'use'], true) || !preg_match('/^[\w:-]+$/', $what)) return 0;
  run('INSERT INTO daily_counts (anon, day, kind, what, total, times) VALUES (?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE total = GREATEST(total, VALUES(total)), times = GREATEST(times, VALUES(times))',
    [$anon, $day, $c['kind'], $what, whole($c, 'total', 100000000), whole($c, 'times', 1000000)]);
  return 1;
}

function save_error(array $e): int {
  $message = text($e, 'message', 300);
  if ($message === '') return 0;
  $source = text($e, 'source', 200);
  $version = text($e, 'version', 12);
  run('INSERT INTO errors (day, hash, version, message, source, stack, device, hits) VALUES (UTC_DATE(), ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE hits = hits + VALUES(hits), last_at = NOW()',
    [sha1("$version|$message|$source"), $version, $message, $source, text($e, 'stack', 2000), text($e, 'device', 40), max(1, whole($e, 'hits', 10000))]);
  return 1;
}

// ---------- Boards and circles ----------

function board(array $me, string $period, string $what, string $last): array {
  $from = 'FROM scores s JOIN racers r ON r.id = s.racer_id WHERE s.period = ? AND s.what = ? AND s.value > 0 AND r.on_global = 1 AND r.hidden = 0';
  $top = run("SELECT r.id, r.name, r.emblem, r.level, s.value $from ORDER BY s.value DESC, s.updated_at, r.id LIMIT " . BOARD_SIZE, [$period, $what])->fetchAll();
  $mine = (int) run('SELECT value FROM scores WHERE racer_id = ? AND period = ? AND what = ?', [$me['id'], $period, $what])->fetchColumn();
  $won = winners(array_column($top, 'id'), $last);
  $listed = $mine > 0 && $me['on_global'] && !$me['hidden'];
  return [
    'top' => array_map(fn($r) => person($r, $me) + ['value' => (int) $r['value'], 'won' => in_array((int) $r['id'], $won, true)], $top),
    'you' => ['value' => $mine, 'rank' => $listed ? 1 + (int) run("SELECT COUNT(*) $from AND s.value > ?", [$period, $what, $mine])->fetchColumn() : null],
    'racers' => (int) run('SELECT COUNT(DISTINCT racer_id) FROM scores WHERE period = ?', [$period])->fetchColumn(),
  ];
}

// Every circle this racer is in, with each member's numbers now and last time.
function circles(array $me, string $period, string $last): array {
  $all = run('SELECT c.* FROM circles c JOIN circle_members m ON m.circle_id = c.id WHERE m.racer_id = ? AND m.removed = 0 ORDER BY m.joined_at, c.id', [$me['id']])->fetchAll();
  return array_map(function ($c) use ($me, $period, $last) {
    $people = [];
    foreach (run('SELECT r.id, r.name, r.emblem, r.level FROM circle_members m JOIN racers r ON r.id = m.racer_id WHERE m.circle_id = ? AND m.removed = 0 ORDER BY m.joined_at, r.id', [$c['id']]) as $r) {
      $people[$r['id']] = person($r, $me) + ['owner' => (int) $r['id'] === (int) $c['owner_id'], 'now' => [], 'last' => []];
    }
    $numbers = run('SELECT s.racer_id, s.period, s.what, s.value FROM scores s JOIN circle_members m ON m.racer_id = s.racer_id WHERE m.circle_id = ? AND m.removed = 0 AND s.period IN (?, ?)', [$c['id'], $period, $last]);
    foreach ($numbers as $n) $people[$n['racer_id']][$n['period'] === $period ? 'now' : 'last'][$n['what']] = (int) $n['value'];
    foreach (winners(array_keys($people), $last) as $id) $people[$id]['won'] = true;
    foreach ($people as &$p) foreach (['now', 'last'] as $when) $p[$when] = (object) $p[$when];
    return ['id' => (int) $c['id'], 'name' => $c['name'], 'code' => $c['code'], 'owner' => (int) $c['owner_id'] === $me['id'], 'members' => array_values($people)];
  }, $all);
}

function share_circle(int $one, int $other): bool {
  return (bool) run('SELECT 1 FROM circle_members a JOIN circle_members b ON b.circle_id = a.circle_id WHERE a.racer_id = ? AND b.racer_id = ? AND a.removed = 0 AND b.removed = 0 LIMIT 1', [$one, $other])->fetchColumn();
}

// The charms waiting for this racer, and whom they have sent one today.
function charms(array $me): array {
  $waiting = run('SELECT c.id, c.what, r.name, r.emblem FROM charms c JOIN racers r ON r.id = c.from_id WHERE c.to_id = ? AND c.taken = 0 AND c.day > UTC_DATE() - INTERVAL ' . CHARM_DAYS . ' DAY ORDER BY c.id LIMIT 50', [$me['id']])->fetchAll();
  $sent = run('SELECT to_id FROM charms WHERE from_id = ? AND day = UTC_DATE()', [$me['id']])->fetchAll(PDO::FETCH_COLUMN);
  return ['charms' => array_map(fn($c) => ['id' => (int) $c['id']] + $c, $waiting), 'sent' => array_map('intval', $sent)];
}

// ---------- Duels on the week's one board ----------

function weekly(int $id, string $period): int {
  return (int) run("SELECT value FROM scores WHERE racer_id = ? AND period = ? AND what = 'weekly'", [$id, $period])->fetchColumn();
}

function set_rival(array $me, string $period, int $rival, int $picked): void {
  run('INSERT INTO rivals (racer_id, period, rival_id, picked) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE rival_id = VALUES(rival_id), picked = VALUES(picked)', [$me['id'], $period, $rival, $picked]);
}

// Someone this racer may be up against: a friend, or anyone on the public boards.
function rival(array $me, int $id, string $period): ?array {
  $r = $id === $me['id'] ? null : run('SELECT * FROM racers WHERE id = ? AND hidden = 0', [$id])->fetch();
  if (!$r) return null;
  $friend = share_circle($me['id'], $id);
  if (!$friend && !$r['on_global']) return null;
  // Only between friends is it told that they picked each other.
  $mutual = $friend && run('SELECT 1 FROM rivals WHERE racer_id = ? AND period = ? AND rival_id = ? AND picked = 1', [$id, $period, $me['id']])->fetchColumn();
  return person($r, $me) + ['friend' => $friend, 'value' => weekly($id, $period), 'mutual' => (bool) $mutual];
}

// Friends who have played the week's board, best first.
function friends_scores(array $me, string $period): array {
  return run("SELECT r.id, r.name, r.emblem, r.level, s.value FROM scores s JOIN racers r ON r.id = s.racer_id
    WHERE s.period = ? AND s.what = 'weekly' AND s.value > 0 AND r.hidden = 0 AND r.id <> ? AND r.id IN
      (SELECT b.racer_id FROM circle_members a JOIN circle_members b ON b.circle_id = a.circle_id WHERE a.racer_id = ? AND a.removed = 0 AND b.removed = 0)
    ORDER BY s.value DESC, s.updated_at, r.id LIMIT 300", [$period, $me['id'], $me['id']])->fetchAll();
}

// The friend whose score is nearest. If none has played, whoever is just above
// on the public board, or the best there if nobody is.
function suggest(array $me, string $period, string $last, array $skip): ?int {
  $at = weekly($me['id'], $period) ?: ($last ? weekly($me['id'], $last) : 0);
  $best = null;
  foreach (friends_scores($me, $period) as $f) {
    if (in_array((int) $f['id'], $skip, true)) continue;
    $gap = abs($f['value'] - $at);
    if ($best === null || $gap < $best[1]) $best = [(int) $f['id'], $gap];
  }
  if ($best) return $best[0];
  $not = array_merge([$me['id']], $skip);
  $from = "SELECT r.id FROM scores s JOIN racers r ON r.id = s.racer_id WHERE s.period = ? AND s.what = 'weekly' AND s.value > 0 AND r.on_global = 1 AND r.hidden = 0 AND r.id NOT IN (" . marks($not) . ')';
  $id = run("$from AND s.value > ? ORDER BY s.value, s.updated_at, r.id LIMIT 1", array_merge([$period], $not, [$at]))->fetchColumn()
    ?: run("$from ORDER BY s.value DESC, s.updated_at, r.id LIMIT 1", array_merge([$period], $not))->fetchColumn();
  return $id ? (int) $id : null;
}

function duel(array $me, string $period, string $last, array $skip): array {
  $row = run('SELECT rival_id, picked FROM rivals WHERE racer_id = ? AND period = ?', [$me['id'], $period])->fetch();
  $rival = $row && !in_array((int) $row['rival_id'], $skip, true) ? rival($me, (int) $row['rival_id'], $period) : null;
  $picked = $rival && $row['picked'];
  // Before the first try, a stranger who was only suggested gives way to a friend
  // who has played: someone may have joined their friends since.
  if ($rival && !$picked && !$rival['friend'] && !weekly($me['id'], $period)) {
    $friends = array_filter(friends_scores($me, $period), fn($f) => !in_array((int) $f['id'], $skip, true));
    if ($friends) $rival = null;
  }
  if (!$rival && $id = suggest($me, $period, $last, $skip)) {
    set_rival($me, $period, $id, 0);
    $rival = rival($me, $id, $period);
  }
  // Someone who hasn't played is no contest yet, so another is offered.
  $other = $rival && !$rival['value'] ? suggest($me, $period, $last, array_merge($skip, [$rival['id']])) : null;
  $chasing = run('SELECT r.id, r.name, r.emblem, r.level, ' . WEEKLY . ' AS value FROM rivals v JOIN racers r ON r.id = v.racer_id
    WHERE v.rival_id = ? AND v.period = ? AND v.picked = 1 AND r.hidden = 0 ORDER BY v.updated_at, r.id LIMIT 500', [$period, $me['id'], $period])->fetchAll();
  $scored = fn($r) => person($r, $me) + ['value' => (int) $r['value']];
  $friends = array_values(array_filter($chasing, fn($r) => share_circle($me['id'], (int) $r['id'])));
  $before = $last ? run('SELECT rival_id FROM rivals WHERE racer_id = ? AND period = ?', [$me['id'], $last])->fetchColumn() : 0;
  $was = $before ? rival($me, (int) $before, $last) : null;
  $mine = $was ? weekly($me['id'], $last) : 0;
  return [
    'rival' => $rival ? $rival + ['picked' => (bool) $picked] : null,
    'offer' => $other ? rival($me, $other, $period) : null,
    'challengers' => array_map($scored, $friends), // friends by name; strangers only as a number
    'others' => count($chasing) - count($friends),
    'friends' => array_map($scored, friends_scores($me, $period)),
    'last' => $was && $was['value'] && $mine ? $was + ['mine' => $mine] : null,
  ];
}

// Which of these racers beat their rival in that week.
function winners(array $ids, string $period): array {
  if (!$ids || !$period) return [];
  return array_map('intval', run("SELECT v.racer_id FROM rivals v
    JOIN scores a ON a.racer_id = v.racer_id AND a.period = v.period AND a.what = 'weekly'
    JOIN scores b ON b.racer_id = v.rival_id AND b.period = v.period AND b.what = 'weekly'
    WHERE v.period = ? AND b.value > 0 AND a.value > b.value AND v.racer_id IN (" . marks($ids) . ')', array_merge([$period], array_values($ids)))->fetchAll(PDO::FETCH_COLUMN));
}

function marks(array $list): string {
  return implode(', ', array_fill(0, count($list), '?'));
}

function person(array $r, array $me): array {
  return ['id' => (int) $r['id'], 'name' => $r['name'], 'emblem' => $r['emblem'], 'level' => (int) $r['level'], 'you' => (int) $r['id'] === $me['id']];
}

function members($circle): int {
  return (int) run('SELECT COUNT(*) FROM circle_members WHERE circle_id = ? AND removed = 0', [$circle])->fetchColumn();
}

function circle_count(array $me): int {
  return (int) run('SELECT COUNT(*) FROM circle_members WHERE racer_id = ? AND removed = 0', [$me['id']])->fetchColumn();
}

function circle_by_code($code): array {
  if (!is_string($code) || !preg_match('/^[' . CODE_LETTERS . ']{6}$/', strtoupper($code))) fail(400, 'bad_code');
  return run('SELECT * FROM circles WHERE code = ?', [strtoupper($code)])->fetch() ?: fail(404, 'no_circle');
}

function circle(array $in, array $me): array {
  return run('SELECT c.* FROM circles c JOIN circle_members m ON m.circle_id = c.id WHERE c.id = ? AND m.racer_id = ? AND m.removed = 0', [whole($in, 'circle', 4294967295), $me['id']])->fetch() ?: fail(404, 'no_circle');
}

function owned(array $in, array $me): array {
  $c = circle($in, $me);
  if ((int) $c['owner_id'] !== $me['id']) fail(403, 'not_owner');
  return $c;
}

// Tries again if the code it drew is taken (MySQL's error 1062).
function with_code(callable $use): void {
  for ($try = 0; ; $try++) {
    $code = '';
    for ($i = 0; $i < 6; $i++) $code .= CODE_LETTERS[random_int(0, strlen(CODE_LETTERS) - 1)];
    try {
      $use($code);
      return;
    } catch (PDOException $e) {
      if ($try >= 4 || ($e->errorInfo[1] ?? 0) !== 1062) throw $e;
    }
  }
}

// ---------- Who is calling ----------

function racer(array $in): array {
  $key = $in['key'] ?? '';
  if (!is_string($key) || !preg_match('/^[0-9a-f]{48}$/', $key)) fail(401, 'unknown_racer');
  $r = run('SELECT * FROM racers WHERE id = ?', [whole($in, 'id', 4294967295)])->fetch();
  if (!$r || !hash_equals($r['key_hash'], hash('sha256', $key))) fail(401, 'unknown_racer');
  return ['id' => (int) $r['id']] + $r;
}

function limit(string $what, int $most, int $seconds): void {
  global $config;
  $bucket = hash('sha256', ($config['salt'] ?? '') . "|$what|" . ($_SERVER['REMOTE_ADDR'] ?? ''));
  $window = intdiv(time(), $seconds) * $seconds;
  run('INSERT INTO rate_limits (bucket, window_start, hits) VALUES (?, ?, 1) ON DUPLICATE KEY UPDATE hits = hits + 1', [$bucket, $window]);
  if ((int) run('SELECT hits FROM rate_limits WHERE bucket = ? AND window_start = ?', [$bucket, $window])->fetchColumn() > $most) fail(429, 'slow_down');
}

function tidy(): void {
  run('DELETE FROM scores WHERE updated_at < NOW() - INTERVAL 120 DAY');
  run('DELETE FROM charms WHERE day < UTC_DATE() - INTERVAL 30 DAY');
  run('DELETE FROM rivals WHERE updated_at < NOW() - INTERVAL 60 DAY');
  run('DELETE FROM rate_limits WHERE window_start < UNIX_TIMESTAMP() - 86400');
  run('DELETE FROM errors WHERE day < UTC_DATE() - INTERVAL 180 DAY');
}

// ---------- Checking what was sent ----------

// A whole number from 0 to $most; anything else becomes the nearest that fits.
function whole(array $in, string $key, int $most): int {
  $n = $in[$key] ?? 0;
  return is_int($n) ? max(0, min($most, $n)) : 0;
}

function text(array $in, string $key, int $most): string {
  $s = $in[$key] ?? '';
  if (!is_string($s) || !preg_match('//u', $s)) return '';
  return preg_match('/^.{0,' . $most . '}/us', $s, $m) ? $m[0] : '';
}

function anon($a): string {
  return is_string($a) && preg_match('/^[0-9a-f]{16}$/', $a) ? $a : fail(400, 'bad_player');
}

// Letters of any alphabet, digits, spaces and . ' -
function name($s, int $most): string {
  $s = is_string($s) ? trim((string) preg_replace('/\s+/u', ' ', $s)) : '';
  return preg_match("/^[\\p{L}\\p{M}\\p{N} .'\\-]{1,$most}$/u", $s) ? $s : fail(400, 'bad_name');
}

function emblem($e): string {
  return in_array($e, EMBLEMS, true) ? $e : fail(400, 'bad_emblem');
}

// A day or a week near today, so nobody fills the past or the future.
function period($p): string {
  if (is_string($p) && preg_match('/^\d{4}-(W\d\d|\d\d-\d\d)$/', $p)) {
    $at = strtotime($p);
    if ($at !== false && abs($at - time()) < 16 * 86400) return $p;
  }
  fail(400, 'bad_period');
}

// ---------- Plumbing ----------

function run(string $sql, array $with = []): PDOStatement {
  $st = $GLOBALS['db']->prepare($sql);
  $st->execute($with);
  return $st;
}

function load_config(): ?array {
  for ($dir = dirname(__DIR__), $i = 0; $i < 4; $i++, $dir = dirname($dir)) {
    $file = "$dir/infinite-arcana-config.php";
    if (@is_file($file)) {
      $config = include $file;
      return is_array($config) ? $config : null;
    }
  }
  return null;
}

function reply(array $with = []): void {
  echo json_encode(['ok' => true] + $with, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

function fail(int $status, string $error) {
  http_response_code($status);
  echo json_encode(['ok' => false, 'error' => $error]);
  exit;
}
