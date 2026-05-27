/*
  # Add mod_versions table, site_config table, and increment_downloads RPC

  1. New Tables
    - `mod_versions` - MOD version management
      - `id` (uuid, primary key)
      - `version_name` (text, unique)
      - `created_at` (timestamptz)
    - `site_config` - Site configuration key-value store
      - `key` (text, primary key)
      - `value` (text)
      - `description` (text)

  2. RPC Functions
    - `increment_downloads(map_id uuid)` - Atomically increment download count

  3. Security
    - Public read access for both tables
    - Public write access (protected by admin token in frontend)
*/

-- Create mod_versions table
CREATE TABLE IF NOT EXISTS mod_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_name text NOT NULL UNIQUE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE mod_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view mod versions"
  ON mod_versions FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can insert mod versions"
  ON mod_versions FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Anyone can update mod versions"
  ON mod_versions FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can delete mod versions"
  ON mod_versions FOR DELETE
  TO public
  USING (true);

-- Create site_config table
CREATE TABLE IF NOT EXISTS site_config (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT ''
);

ALTER TABLE site_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view site config"
  ON site_config FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Anyone can update site config"
  ON site_config FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can insert site config"
  ON site_config FOR INSERT
  TO public
  WITH CHECK (true);

-- Insert default site config values
INSERT INTO site_config (key, value, description) VALUES
  ('site_title', 'PEAK-MAP 地图仓库', '浏览器标签页标题'),
  ('site_heading', '地图画廊', '页面头部大标题'),
  ('site_footer', '© 2025 PEAK-MAP | 所有地图版权归原作者所有', '页脚文字'),
  ('home_description', '发现和分享最好的游戏地图', '首页描述文字'),
  ('upload_hint', '填写地图信息并上传文件，JSON文件不超过2MB，图片不超过1MB', '上传表单提示语')
ON CONFLICT (key) DO NOTHING;

-- Create RPC function for atomic download increment
CREATE OR REPLACE FUNCTION increment_downloads(map_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE maps
  SET downloads = downloads + 1
  WHERE id = map_id;
END;
$$ LANGUAGE plpgsql;
