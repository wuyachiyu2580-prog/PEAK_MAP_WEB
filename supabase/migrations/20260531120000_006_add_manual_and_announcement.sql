/*
  # Add offline manual URL and announcement settings

  1. New site_config entries
    - `peak_manual_url`        - 离线手册下载文件 URL（管理员上传完整 HTML 后写入；为空则首页不显示下载按钮）
    - `announcement_enabled`   - 是否启用更新公告（'true'/'false'）
    - `announcement_title`     - 公告标题
    - `announcement_content`   - 公告正文（纯文本，支持换行）
    - `announcement_version`   - 公告版本号（时间戳，用于判断是否更新过）
*/

INSERT INTO site_config (key, value, description) VALUES
  ('peak_manual_url',      '',                                       '离线手册下载文件 URL（管理员上传后写入；为空则首页不显示下载按钮）'),
  ('announcement_enabled', 'false',                                  '是否启用更新公告弹窗（true/false）'),
  ('announcement_title',   '更新公告',                                '公告弹窗标题'),
  ('announcement_content', '',                                       '公告正文内容（支持换行）'),
  ('announcement_version', '',                                       '公告版本号，更新公告时自动写入时间戳')
ON CONFLICT (key) DO NOTHING;
