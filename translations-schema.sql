CREATE TABLE IF NOT EXISTS translations (
    id TEXT PRIMARY KEY,
    course TEXT NOT NULL,
    question_number INTEGER,
    title TEXT,
    source_kind TEXT NOT NULL CHECK (source_kind IN ('site-image', 'site-text', 'upload')),
    source TEXT NOT NULL,
    revision TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'ready', 'failed')),
    translation TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    next_attempt INTEGER NOT NULL DEFAULT 0,
    last_error TEXT
);

CREATE INDEX IF NOT EXISTS translations_by_course ON translations(course, status, question_number);
CREATE INDEX IF NOT EXISTS translations_pending ON translations(status, next_attempt);

CREATE TABLE IF NOT EXISTS translation_schedule (
    id INTEGER PRIMARY KEY,
    locked_until INTEGER NOT NULL,
    catalog_revision TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO translation_schedule (id, locked_until) VALUES (1, 0);
