-- 练习用的表结构：一个简化版的 IntelligentClip 数据库
-- 用户 1 -> N 剪藏，剪藏 N <-> N 标签

CREATE TABLE users (
  id         serial PRIMARY KEY,
  email      text NOT NULL UNIQUE,
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE clips (
  id         serial PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title      text NOT NULL,
  url        text NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('article', 'video', 'screenshot')),
  word_count integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tags (
  id   serial PRIMARY KEY,
  name text NOT NULL UNIQUE
);

CREATE TABLE clip_tags (
  clip_id integer NOT NULL REFERENCES clips (id) ON DELETE CASCADE,
  tag_id  integer NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  PRIMARY KEY (clip_id, tag_id)
);
