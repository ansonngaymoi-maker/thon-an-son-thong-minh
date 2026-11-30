import { createClient } from '@supabase/supabase-js';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const stripMarkdown = (str = '') =>
  String(str)
    .replace(/[#*_`>~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export default async function handler(req, res) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'thon-an-son-thong-minh.vercel.app';
  const origin = `${proto}://${host}`;

  const rawId = String(req.query?.id || '').trim();
  const rawType = String(req.query?.type || '').trim();

  let title = 'Thôn An Sơn – Xã Cam Lộ, Tỉnh Quảng Trị';
  let description = 'Cổng thông tin, thông báo, tin tức và thư viện số Thôn An Sơn, xã Cam Lộ, tỉnh Quảng Trị.';
  let image = `${origin}/logo.png`;
  let targetUrl = `${origin}/`;

  if (rawId) {
    targetUrl = `${origin}/?post=${encodeURIComponent(rawId)}`;
  }

  if (supabaseUrl && supabaseKey && rawId) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);

      const candidateTables = rawType
        ? [rawType, 'announcements', 'news', 'schedules', 'digital_albums']
        : ['announcements', 'news', 'schedules', 'digital_albums'];

      const uniqueTables = [...new Set(candidateTables)];

      for (const table of uniqueTables) {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .eq('id', rawId)
          .maybeSingle();

        if (!error && data) {
          const itemTitle =
            data.title ||
            data.tieu_de ||
            data.name ||
            'Thông tin Thôn An Sơn – Xã Cam Lộ';

          const rawContent =
            data.summary ||
            data.content ||
            data.noi_dung ||
            data.description ||
            description;

          const cleanDesc = stripMarkdown(rawContent).slice(0, 180) || description;

          const rawImg =
            data.image_url ||
            data.cover_url ||
            data.thumbnail_url ||
            data.image ||
            '';

          title = `${itemTitle} | Thôn An Sơn – Xã Cam Lộ`;
          description = cleanDesc;
          if (rawImg && /^https?:\/\//i.test(rawImg)) {
            image = rawImg;
          }
          break;
        }
      }
    } catch (_) {
      // Nếu lỗi truy vấn vẫn trả về thẻ mặc định an toàn của trang thôn
    }
  }

  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeImage = escapeHtml(image);
  const safeTarget = escapeHtml(targetUrl);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');

  res.status(200).send(`<!doctype html>
<html lang="vi">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />

    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Thôn An Sơn – Xã Cam Lộ, Tỉnh Quảng Trị" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:secure_url" content="${safeImage}" />
    <meta property="og:url" content="${safeTarget}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${safeImage}" />

    <meta http-equiv="refresh" content="0;url=${safeTarget}" />
  </head>
  <body style="font-family: system-ui, -apple-system, sans-serif; padding: 24px; text-align: center; color: #1e293b;">
    <p>Đang mở nội dung <strong>${safeTitle}</strong>...</p>
    <p><a href="${safeTarget}" style="color: #15803d; font-weight: 600;">Bấm vào đây nếu trình duyệt không tự chuyển trang</a></p>
    <script>
      window.location.replace(${JSON.stringify(targetUrl)});
    </script>
  </body>
</html>`);
}
