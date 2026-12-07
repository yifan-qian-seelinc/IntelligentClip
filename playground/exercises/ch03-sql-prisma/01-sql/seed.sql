INSERT INTO users (id, email, name) VALUES
  (1, 'alice@example.com', 'Alice'),
  (2, 'bob@example.com', 'Bob'),
  (3, 'carol@example.com', 'Carol'),
  (4, 'dave@example.com', 'Dave');

INSERT INTO tags (id, name) VALUES
  (1, 'nodejs'),
  (2, 'react'),
  (3, 'database'),
  (4, 'ai'),
  (5, 'unused');

INSERT INTO clips (id, user_id, title, url, kind, word_count, created_at) VALUES
  (1,  1, 'Node.js Event Loop Explained', 'https://a.dev/event-loop',       'article',    1800, '2026-01-05 10:00+08'),
  (2,  1, 'React Server Components',      'https://a.dev/rsc',              'article',    2400, '2026-01-08 09:00+08'),
  (3,  2, 'Intro to PostgreSQL Indexes',  'https://b.dev/pg-index',         'article',    3100, '2026-01-10 12:00+08'),
  (4,  1, 'NestJS Crash Course',          'https://youtube.com/watch?v=n1', 'video',      NULL, '2026-01-12 20:00+08'),
  (5,  3, 'Prompt Engineering Basics',    'https://c.dev/prompt',           'article',    1200, '2026-01-15 08:30+08'),
  (6,  2, 'Bilibili: Node streams',       'https://bilibili.com/video/BV1', 'video',      NULL, '2026-01-18 21:00+08'),
  (7,  3, 'Dashboard screenshot',         'https://c.dev/dash',             'screenshot', NULL, '2026-01-20 14:00+08'),
  (8,  1, 'Understanding node:stream',    'https://a.dev/streams',          'article',    2600, '2026-01-22 11:00+08'),
  (9,  2, 'Transactions in Practice',     'https://b.dev/tx',               'article',    2900, '2026-01-25 16:00+08'),
  (10, 3, 'LLM Agents with Node',         'https://c.dev/agents',           'article',    3500, '2026-01-28 19:00+08'),
  (11, 2, 'Query plan screenshot',        'https://b.dev/plan',             'screenshot', NULL, '2026-02-01 10:00+08'),
  (12, 1, 'Vector search in Postgres',    'https://a.dev/vector',           'video',      NULL, '2026-02-03 09:00+08');

INSERT INTO clip_tags (clip_id, tag_id) VALUES
  (1, 1), (2, 2), (3, 3), (4, 1), (5, 4), (6, 1), (8, 1),
  (9, 3), (10, 4), (10, 1), (11, 3), (12, 3), (12, 4);

SELECT setval('users_id_seq', 4);
SELECT setval('tags_id_seq', 5);
SELECT setval('clips_id_seq', 12);
