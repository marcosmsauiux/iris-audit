-- Audit suppressions: URLs that should be silenced in future audits (false positives)
CREATE TABLE IF NOT EXISTS audit_suppressions (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id     uuid        NOT NULL REFERENCES sites ON DELETE CASCADE,
  affected_url text       NOT NULL,
  reason      text,
  created_by  uuid        REFERENCES profiles,
  created_at  timestamp   DEFAULT now(),
  UNIQUE (site_id, affected_url)
);

ALTER TABLE audit_suppressions ENABLE ROW LEVEL SECURITY;

-- Admin: full access
CREATE POLICY "admin_all_suppressions" ON audit_suppressions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Viewer: read only
CREATE POLICY "viewer_read_suppressions" ON audit_suppressions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'viewer'
    )
  );
