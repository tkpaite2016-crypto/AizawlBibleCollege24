/*
# Add Christmas theme display controls

1. Plain-English summary
- Adds saved display values for the existing Christmas theme.
- Administrators can adjust character sizes, gift size, snowflake size, snowfall amount, and sleigh speed from the Site Settings screen.
- Public pages continue to read these values through the existing public site-settings read access.

2. New setting records
- `christmas_santa_size`: Santa width in pixels; default 150.
- `christmas_reindeer_size`: Reindeer and sleigh width in pixels; default 144.
- `christmas_gift_size`: Dropped gift size in pixels; default 15.
- `christmas_snowflake_size`: Base snowflake size in pixels; default 10.
- `christmas_snow_density`: Number of snowflakes shown at once; default 34.
- `christmas_flight_speed`: Reindeer flight duration in seconds; default 22.

3. Modified tables
- Adds rows to the existing `public.site_settings` table only.
- No tables, columns, user records, or existing setting values are removed or changed.

4. Security
- Reuses the existing `site_settings` policies: public visitors can read display settings, while authenticated administrators control changes through the existing admin write rules.
- No new tables, policies, grants, authentication flows, or public write access are introduced.

5. Important notes
- `ON CONFLICT DO NOTHING` preserves any values already configured in the database.
- The frontend constrains slider values to safe visual ranges before saving them.
*/

INSERT INTO public.site_settings (setting_key, setting_value, setting_type, description)
VALUES
  ('christmas_santa_size', '150', 'text', 'Christmas Santa width in pixels'),
  ('christmas_reindeer_size', '144', 'text', 'Christmas reindeer and sleigh width in pixels'),
  ('christmas_gift_size', '15', 'text', 'Christmas dropped gift size in pixels'),
  ('christmas_snowflake_size', '10', 'text', 'Christmas snowflake base size in pixels'),
  ('christmas_snow_density', '34', 'text', 'Number of Christmas snowflakes shown'),
  ('christmas_flight_speed', '22', 'text', 'Reindeer flight duration in seconds')
ON CONFLICT (setting_key) DO NOTHING;
