-- Christmas theme settings (public read, admin write — policies already cover this)
INSERT INTO site_settings (setting_key, setting_value, setting_type, description)
VALUES
  ('christmas_theme_enabled', 'false', 'text', 'Christmas theme: Santa, reindeer sleigh and festive effects on public pages (true/false)'),
  ('christmas_theme_snow', 'true', 'text', 'Christmas theme: falling snowflakes (true/false)')
ON CONFLICT (setting_key) DO NOTHING;

-- Realtime: instant sync of settings changes to all visitors
ALTER PUBLICATION supabase_realtime ADD TABLE public.site_settings;
