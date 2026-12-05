-- Apply to the separate AI_BUDGET D1 database, never to the cricket archive.
CREATE TABLE IF NOT EXISTS ai_daily_budget(day TEXT PRIMARY KEY, used INTEGER NOT NULL CHECK(used>=0));
CREATE TABLE IF NOT EXISTS edge_daily_budget(day TEXT PRIMARY KEY, requests INTEGER NOT NULL CHECK(requests>=0), units INTEGER NOT NULL CHECK(units>=0));
