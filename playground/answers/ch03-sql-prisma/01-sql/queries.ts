export const queries: Record<string, string> = {
  q01: `
    SELECT title, url
    FROM clips
    WHERE kind = 'video'
    ORDER BY created_at`,

  q02: `
    SELECT id, title
    FROM clips
    WHERE title ILIKE '%node%'
    ORDER BY id`,

  q03: `
    SELECT kind, count(*) AS clip_count
    FROM clips
    GROUP BY kind
    ORDER BY clip_count DESC`,

  q04: `
    SELECT c.title, u.name AS author
    FROM clips c
    JOIN users u ON u.id = c.user_id
    ORDER BY c.id
    LIMIT 5`,

  // count(c.id) 而不是 count(*)：没有剪藏的用户，LEFT JOIN 后 c.id 是 NULL，count(c.id) 才会得到 0
  q05: `
    SELECT u.name, count(c.id) AS clip_count
    FROM users u
    LEFT JOIN clips c ON c.user_id = u.id
    GROUP BY u.id, u.name
    ORDER BY clip_count DESC, u.name`,

  q06: `
    SELECT c.title
    FROM clips c
    JOIN clip_tags ct ON ct.clip_id = c.id
    JOIN tags t ON t.id = ct.tag_id
    WHERE t.name = 'nodejs'
    ORDER BY c.title`,

  q07: `
    SELECT u.name
    FROM users u
    JOIN clips c ON c.user_id = u.id
    GROUP BY u.id, u.name
    HAVING count(*) > 3
    ORDER BY u.name`,

  q08: `
    SELECT id
    FROM clips
    ORDER BY created_at DESC
    LIMIT 3 OFFSET 3`,

  // 写法一：DISTINCT ON（PostgreSQL 特有，最简洁）。另外两种写法见 ANSWER.md
  q09: `
    SELECT name, title
    FROM (
      SELECT DISTINCT ON (u.id) u.name, c.title
      FROM users u
      JOIN clips c ON c.user_id = u.id
      ORDER BY u.id, c.created_at DESC
    ) latest
    ORDER BY name`,

  q10: `
    SELECT t.name
    FROM tags t
    WHERE NOT EXISTS (SELECT 1 FROM clip_tags ct WHERE ct.tag_id = t.id)`,

  // avg 会自动忽略 NULL；round 返回 numeric，转成 int 方便比较
  q11: `
    SELECT u.name, round(avg(c.word_count))::int AS avg_words
    FROM users u
    JOIN clips c ON c.user_id = u.id
    WHERE c.kind = 'article'
    GROUP BY u.id, u.name
    ORDER BY avg_words DESC`
}

export const createUrlIndexSql = `CREATE INDEX clips_url_idx ON clips (url)`
