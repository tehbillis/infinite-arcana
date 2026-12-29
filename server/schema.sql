-- Infinite Arcana's database (MySQL 5.7 or later, MariaDB 10.3 or later).
-- Import it in phpMyAdmin. It only adds what is missing and never drops a
-- table, so importing a newer copy later is safe.

-- ---------- Playing together ----------

-- Someone who joined. There are no passwords or emails: joining gives the
-- device a random key, and only the key's hash is kept here.
CREATE TABLE IF NOT EXISTS racers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  key_hash CHAR(64) NOT NULL,
  name VARCHAR(16) NOT NULL,
  emblem VARCHAR(12) NOT NULL,
  on_global TINYINT(1) NOT NULL DEFAULT 1, -- 0: seen only in their own circles
  hidden TINYINT(1) NOT NULL DEFAULT 0, -- set to 1 by hand to take a bad name off the boards
  level INT UNSIGNED NOT NULL DEFAULT 1,
  total_stars INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One number for one racer in one stretch of time: a week ('2026-W52') or a
-- day ('2026-12-27'). What is counted is a word, so a new race needs no new table.
CREATE TABLE IF NOT EXISTS scores (
  racer_id INT UNSIGNED NOT NULL,
  period CHAR(10) NOT NULL,
  what VARCHAR(12) NOT NULL,
  value INT UNSIGNED NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (racer_id, period, what),
  KEY board (period, what, value),
  CONSTRAINT scores_racer FOREIGN KEY (racer_id) REFERENCES racers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A circle of friends, joined with its code.
CREATE TABLE IF NOT EXISTS circles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code CHAR(6) NOT NULL,
  name VARCHAR(24) NOT NULL,
  owner_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY code (code),
  CONSTRAINT circles_owner FOREIGN KEY (owner_id) REFERENCES racers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Someone the owner removed keeps a row, so the old code can't bring them back.
CREATE TABLE IF NOT EXISTS circle_members (
  circle_id INT UNSIGNED NOT NULL,
  racer_id INT UNSIGNED NOT NULL,
  removed TINYINT(1) NOT NULL DEFAULT 0,
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (circle_id, racer_id),
  KEY racer (racer_id),
  CONSTRAINT members_circle FOREIGN KEY (circle_id) REFERENCES circles (id) ON DELETE CASCADE,
  CONSTRAINT members_racer FOREIGN KEY (racer_id) REFERENCES racers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A charm from one racer to another: one a day at most.
CREATE TABLE IF NOT EXISTS charms (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  from_id INT UNSIGNED NOT NULL,
  to_id INT UNSIGNED NOT NULL,
  day DATE NOT NULL,
  what VARCHAR(12) NOT NULL,
  taken TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY once_a_day (from_id, to_id, day),
  KEY waiting (to_id, taken, day),
  CONSTRAINT charms_from FOREIGN KEY (from_id) REFERENCES racers (id) ON DELETE CASCADE,
  CONSTRAINT charms_to FOREIGN KEY (to_id) REFERENCES racers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Whom each racer is up against on the week's one board. The choice is theirs
-- alone, and changes nobody else's. picked: 0 while it is only a suggestion.
CREATE TABLE IF NOT EXISTS rivals (
  racer_id INT UNSIGNED NOT NULL,
  period CHAR(10) NOT NULL,
  rival_id INT UNSIGNED NOT NULL,
  picked TINYINT(1) NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (racer_id, period),
  KEY chased (rival_id, period, picked),
  CONSTRAINT rivals_racer FOREIGN KEY (racer_id) REFERENCES racers (id) ON DELETE CASCADE,
  CONSTRAINT rivals_rival FOREIGN KEY (rival_id) REFERENCES racers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Calls counted by address, hashed so no address can be read back.
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket CHAR(64) NOT NULL,
  window_start INT UNSIGNED NOT NULL,
  hits INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
) ENGINE=InnoDB DEFAULT CHARSET=ascii;

-- ---------- How the game is played ----------
-- A player is a random id made on their phone. It is joined to a racer's name
-- only while they play together; when they leave, the name goes and the
-- numbers stay. Deleting a row in players deletes all that player sent.

CREATE TABLE IF NOT EXISTS players (
  anon CHAR(16) NOT NULL,
  racer_id INT UNSIGNED NULL,
  first_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  level INT UNSIGNED NOT NULL DEFAULT 1,
  stars INT UNSIGNED NOT NULL DEFAULT 0,
  stardust INT UNSIGNED NOT NULL DEFAULT 0,
  powerups INT UNSIGNED NOT NULL DEFAULT 0,
  theme VARCHAR(12) NOT NULL DEFAULT '',
  device VARCHAR(40) NOT NULL DEFAULT '',
  installed TINYINT(1) NOT NULL DEFAULT 0,
  version VARCHAR(12) NOT NULL DEFAULT '',
  PRIMARY KEY (anon),
  KEY racer (racer_id),
  CONSTRAINT players_racer FOREIGN KEY (racer_id) REFERENCES racers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Each try at a level. Moves bought after a loss update the same row.
CREATE TABLE IF NOT EXISTS attempts (
  anon CHAR(16) NOT NULL,
  attempt_key CHAR(10) NOT NULL,
  played_at DATETIME NOT NULL, -- by the player's own clock
  version VARCHAR(12) NOT NULL,
  level INT UNSIGNED NOT NULL,
  attempt SMALLINT UNSIGNED NOT NULL,
  ended VARCHAR(5) NOT NULL, -- won, lost or quit
  replay TINYINT(1) NOT NULL,
  stars TINYINT UNSIGNED NOT NULL,
  score INT UNSIGNED NOT NULL,
  moves_allowed SMALLINT UNSIGNED NOT NULL,
  moves_used SMALLINT UNSIGNED NOT NULL,
  moves_left SMALLINT UNSIGNED NOT NULL,
  goal_done TINYINT UNSIGNED NOT NULL, -- per cent of the goal reached
  bought TINYINT UNSIGNED NOT NULL, -- times more moves were bought
  powerups SMALLINT UNSIGNED NOT NULL,
  streak SMALLINT UNSIGNED NOT NULL,
  gift VARCHAR(12) NOT NULL, -- the streak's gift, if any
  seconds MEDIUMINT UNSIGNED NOT NULL,
  PRIMARY KEY (anon, attempt_key),
  KEY level (level),
  KEY played (played_at),
  CONSTRAINT attempts_player FOREIGN KEY (anon) REFERENCES players (anon) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per player and day: stardust earned ('earn') and spent ('spend'), and the
-- parts of the game used ('use').
CREATE TABLE IF NOT EXISTS daily_counts (
  anon CHAR(16) NOT NULL,
  day DATE NOT NULL,
  kind VARCHAR(5) NOT NULL,
  what VARCHAR(40) NOT NULL,
  total INT UNSIGNED NOT NULL,
  times INT UNSIGNED NOT NULL,
  PRIMARY KEY (anon, day, kind, what),
  KEY what (kind, what),
  CONSTRAINT counts_player FOREIGN KEY (anon) REFERENCES players (anon) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Errors on players' phones: one row for each a day, counted.
CREATE TABLE IF NOT EXISTS errors (
  day DATE NOT NULL,
  hash CHAR(40) NOT NULL,
  version VARCHAR(12) NOT NULL,
  message VARCHAR(300) NOT NULL,
  source VARCHAR(200) NOT NULL,
  stack TEXT NOT NULL,
  device VARCHAR(40) NOT NULL,
  hits INT UNSIGNED NOT NULL DEFAULT 0,
  last_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (day, hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------- Ready to read ----------
-- Listed beside the tables in phpMyAdmin. Export saves one as a spreadsheet.

CREATE OR REPLACE VIEW play_log AS
SELECT a.played_at, COALESCE(r.name, CONCAT('#', LEFT(a.anon, 6))) AS player, a.level, a.attempt, a.ended, a.replay, a.stars, a.score,
  a.moves_allowed, a.moves_used, a.moves_left, a.goal_done, a.bought, a.powerups, a.streak, a.gift, a.seconds, a.version
FROM attempts a JOIN players p ON p.anon = a.anon LEFT JOIN racers r ON r.id = p.racer_id;

CREATE OR REPLACE VIEW level_summary AS
SELECT level, COUNT(*) AS attempts, COUNT(DISTINCT anon) AS players, ROUND(100 * AVG(ended = 'won')) AS win_pct,
  ROUND(100 * AVG(stars = 3)) AS three_star_pct, ROUND(100 * AVG(CASE WHEN replay = 0 AND attempt = 1 THEN ended = 'won' END)) AS first_try_win_pct,
  SUM(ended = 'quit') AS quits, ROUND(AVG(CASE WHEN ended = 'won' THEN moves_left END), 1) AS moves_left_on_win,
  ROUND(AVG(CASE WHEN ended <> 'won' THEN goal_done END)) AS goal_done_on_loss, ROUND(AVG(bought), 2) AS bought, ROUND(AVG(seconds)) AS seconds
FROM attempts GROUP BY level;

CREATE OR REPLACE VIEW stardust_sources AS
SELECT kind, what, SUM(total) AS stardust, SUM(times) AS times, COUNT(DISTINCT anon) AS players
FROM daily_counts WHERE kind IN ('earn', 'spend') GROUP BY kind, what;

CREATE OR REPLACE VIEW feature_use AS
SELECT what AS feature, COUNT(DISTINCT anon) AS players, SUM(times) AS times FROM daily_counts WHERE kind = 'use' GROUP BY what;

CREATE OR REPLACE VIEW player_summary AS
SELECT COALESCE(r.name, CONCAT('#', LEFT(p.anon, 6))) AS player, p.first_seen, p.last_seen,
  (SELECT COUNT(DISTINCT DATE(a.played_at)) FROM attempts a WHERE a.anon = p.anon) AS days_played,
  (SELECT COUNT(*) FROM attempts a WHERE a.anon = p.anon) AS attempts,
  p.level, p.stars, p.stardust, p.powerups, p.theme, p.device, p.installed, p.version
FROM players p LEFT JOIN racers r ON r.id = p.racer_id;

CREATE OR REPLACE VIEW error_summary AS
SELECT hash, MAX(version) AS version, MAX(message) AS message, MAX(source) AS source, SUM(hits) AS hits, MIN(day) AS first_day, MAX(day) AS last_day
FROM errors GROUP BY hash;
