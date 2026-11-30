import { createClient } from '@supabase/supabase-js';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const stripMeta = (raw = '') => {
  let text = String(raw || '');
  if (text.startsWith('__ANN_SCHEDULE__:')) {
    const nl = text.indexOf('\n');
    text = nl === -1 ? '' : text.slice(nl + 1);
  }
  if (text.startsWith('__IS_NEWS__:1\n')) {
    text = text.slice('__IS_NEWS__:1\n'.length);
  }
  let embeddedImg = '';
  if (text.startsWith('__NEWS_IMAGE__:')) {
    const nl = text.indexOf('\n');
    if (nl !== -1) {
      try {
        const meta = JSON.parse(text.slice('__NEWS_IMAGE__:'.length, nl));
        embeddedImg = String(meta?.imageUrl || '');
      } catch (_e) {}
      text = text.slice(nl + 1);
    }
  }
  return {
    cleanText: text.replace(/[#*_`>~-]/g, ' ').replace(/\s+/g, ' ').trim(),
    embeddedImg,
  };
};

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
  const rawType = String(req.query?.type || 'announcements').trim();

  let title = 'Thôn An Sơn – Xã Cam Lộ, Tỉnh Quảng Trị';
  let description = 'Cổng thông tin cộng đồng, thông báo, tin tức và thư viện ảnh Thôn An Sơn, xã Cam Lộ, tỉnh Quảng Trị.';
  let image = `${origin}/logo.png`;
  let targetUrl = rawId ? `${origin}/?post=${encodeURIComponent(`${rawType}-${rawId}`)}` : `${origin}/`;

  if (supabaseUrl && supabaseKey && rawId) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const tables = [...new Set([rawType, 'announcements', 'news', 'events'])];

      for (const table of tables) {
        const { data, error } = await supabase
          .from(table)
          .select('*')
          .eq('id', rawId)
          .maybeSingle();

        if (!error && data) {
          const itemTitle = data.title || 'Thông tin Thôn An Sơn – Xã Cam Lộ';
          const parsed = stripMeta(data.content || data.description || '');
          const desc = parsed.cleanText.slice(0, 180) || description;
          const img = data.image_url || parsed.embeddedImg || '';

          title = `${itemTitle} | Thôn An Sơn – Xã Cam Lộ`;
          description = desc;
          if (img && /^https?:\/\//i.test(img)) {
            image = img;
          }
          targetUrl = `${origin}/?post=${encodeURIComponent(`${table}-${rawId}`)}`;
          break;
        }
      }
    } catch (_e) {}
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
    <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
  </body>
</html>`);
}
