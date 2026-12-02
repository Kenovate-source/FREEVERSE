-- Founder meetings and reports. Both are the Founder's own records: nothing here grants authority or executes anything.
-- A report is a stored snapshot of aggregate platform facts at one moment (no private content). A meeting is a plan, notes and action items.
CREATE TABLE founder_reports (
  id @ID PRIMARY KEY,
  title TEXT NOT NULL,
  body @JSON NOT NULL DEFAULT '{}',
  created_by @ID REFERENCES users(id) ON DELETE SET NULL,
  created_at @TS NOT NULL DEFAULT @NOW
);
CREATE INDEX founder_reports_idx ON founder_reports (created_at);
CREATE TABLE founder_meetings (
  id @ID PRIMARY KEY,
  title TEXT NOT NULL,
  scheduled_at @TS NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','held','cancelled')),
  attendees @JSON NOT NULL DEFAULT '[]',
  agenda @JSON NOT NULL DEFAULT '[]',
  notes TEXT NOT NULL DEFAULT '',
  actions @JSON NOT NULL DEFAULT '[]',
  briefing @JSON,
  created_by @ID REFERENCES users(id) ON DELETE SET NULL,
  created_at @TS NOT NULL DEFAULT @NOW,
  updated_at @TS NOT NULL DEFAULT @NOW
);
CREATE INDEX founder_meetings_idx ON founder_meetings (scheduled_at);
