// Atomic reservation: counts failed provider calls as well; no retries or refunds.
export const budgetSchema='CREATE TABLE IF NOT EXISTS ai_daily_budget(day TEXT PRIMARY KEY, used INTEGER NOT NULL CHECK(used>=0))';
export const reserveSQL='INSERT INTO ai_daily_budget(day,used) VALUES (?,1) ON CONFLICT(day) DO UPDATE SET used=used+1 WHERE used < ? RETURNING used';
